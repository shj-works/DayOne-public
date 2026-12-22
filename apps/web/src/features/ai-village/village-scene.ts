import { type VRM, type VRMHumanBoneName, VRMLoaderPlugin, VRMUtils } from "@pixiv/three-vrm";
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { VILLAGE_SKY } from "./village";

// 주민 사이 간격(m).
const SPACING = 0.75;
// 화면에 담을 세로 높이(m)와 가로로 더 둘 여유(m). 주민 키(1.6m 안팎)에 위아래 여유를 둔 값이다.
const VIEW_HEIGHT = 1.9;
const SIDE_MARGIN = 0.8;
// 카메라가 바라보는 높이(m)와 세로 시야각(도).
const LOOK_HEIGHT = 0.85;
const FOV = 30;
// 위팔을 내리는 각도(라디안). VRM 기본 자세는 팔을 옆으로 편 T 자세다.
const ARM_DOWN = 1.25;
// 프레임 사이 시간의 상한(초). 화면을 가렸다가 다시 보일 때 머리카락 흔들림이 한 번에 튀지 않게 한다.
const MAX_STEP = 0.1;

type Resident = { vrm: VRM; hips: THREE.Object3D; spine: THREE.Object3D };

export type VillageScene = { dispose(): void };

// 받은 VRM 파일을 container 안에 캔버스를 만들어 나란히 세우고, 몸을 살짝 흔들며 눈을 깜박이게 한다.
// 파일 순서대로 왼쪽부터 선다. 준비가 끝나면 돌려주고, 그 뒤로는 화면에 보일 때만 그린다.
// signal 이 중간에 끊기거나 실패하면 만든 것을 모두 풀고 오류를 던진다. 다 쓴 뒤에는 dispose 로 그래픽 메모리까지 푼다.
export async function mountVillage(
  container: HTMLElement,
  files: readonly ArrayBuffer[],
  signal: AbortSignal,
): Promise<VillageScene> {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  const canvas = renderer.domElement;
  // 주민 이름과 모델은 화면 아래 목록에 글로 있으므로, 화면 읽기 프로그램은 캔버스를 건너뛴다.
  canvas.setAttribute("aria-hidden", "true");
  Object.assign(canvas.style, { display: "block", width: "100%", height: "100%" });
  container.append(canvas);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(VILLAGE_SKY);
  const light = new THREE.DirectionalLight(0xffffff, Math.PI);
  light.position.set(1, 1.5, 2);
  scene.add(light);
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.05, 50);

  const residents: Resident[] = [];
  let elapsed = 0;
  let last: number | null = null;
  const resize = new ResizeObserver(fit);
  // 화면 밖으로 스크롤하면 그리기를 멈추고, 다시 보이면 이어 그린다.
  const visibility = new IntersectionObserver((entries) => {
    renderer.setAnimationLoop(entries.at(-1)?.isIntersecting === true ? tick : null);
  });

  // 캔버스 크기를 container 에 맞추고, 주민이 모두 들어오도록 카메라 거리를 정한다.
  // 세로 높이와 가로 폭 가운데 더 먼 거리가 필요한 쪽에 맞춘다. 좁은 화면에서는 가로 폭이 거리를 정한다.
  function fit() {
    const { clientWidth: width, clientHeight: height } = container;
    if (width === 0 || height === 0) return;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    const halfTan = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    const rowWidth = (files.length - 1) * SPACING + SIDE_MARGIN;
    const distance = Math.max(VIEW_HEIGHT / (2 * halfTan), rowWidth / (2 * halfTan * camera.aspect));
    camera.position.set(0, LOOK_HEIGHT + 0.1, distance);
    camera.lookAt(0, LOOK_HEIGHT, 0);
    camera.updateProjectionMatrix();
  }

  function tick(time: number) {
    const step = last === null ? 0 : Math.min((time - last) / 1000, MAX_STEP);
    last = time;
    elapsed += step;
    residents.forEach(({ vrm, hips, spine }, index) => {
      hips.rotation.y = Math.sin(elapsed * 0.6 + index * 2) * 0.12;
      spine.rotation.z = Math.sin(elapsed * 0.5 + index * 2) * 0.03;
      vrm.expressionManager?.setValue("blink", (elapsed + index * 1.7) % 4 < 0.15 ? 1 : 0);
      vrm.update(step);
    });
    renderer.render(scene, camera);
  }

  function dispose() {
    renderer.setAnimationLoop(null);
    resize.disconnect();
    visibility.disconnect();
    VRMUtils.deepDispose(scene);
    renderer.dispose();
    renderer.forceContextLoss();
    canvas.remove();
  }

  try {
    const loader = new GLTFLoader();
    loader.register((parser) => new VRMLoaderPlugin(parser));
    for (const [index, file] of files.entries()) {
      const gltf = await loader.parseAsync(file, "");
      const vrm = gltf.userData.vrm as VRM;
      // 쓰지 않는 정점과 뼈대를 정리해 그리기 부담을 줄인다.
      VRMUtils.removeUnnecessaryVertices(gltf.scene);
      VRMUtils.combineSkeletons(gltf.scene);
      // 뼈로 움직이는 몸은 처음 크기로 잡은 경계 상자를 벗어나므로, 화면 밖 판정으로 몸 일부가 사라지지 않게 끈다.
      vrm.scene.traverse((object) => {
        object.frustumCulled = false;
      });
      vrm.scene.position.x = (index - (files.length - 1) / 2) * SPACING;
      bone(vrm, "leftUpperArm").rotation.z = -ARM_DOWN;
      bone(vrm, "rightUpperArm").rotation.z = ARM_DOWN;
      scene.add(vrm.scene);
      residents.push({ vrm, hips: bone(vrm, "hips"), spine: bone(vrm, "spine") });
      signal.throwIfAborted();
    }
    fit();
    for (const { vrm } of residents) vrm.update(0);
    // 그리기 프로그램을 미리 만들어 두어 첫 그리기에서 화면이 멈추는 시간을 줄인다.
    await renderer.compileAsync(scene, camera);
    signal.throwIfAborted();
  } catch (error) {
    dispose();
    throw error;
  }
  resize.observe(container);
  visibility.observe(container);
  return { dispose };
}

// VRM 이 반드시 갖는 사람 뼈(hips, spine, 위팔 등)를 꺼낸다.
function bone(vrm: VRM, name: VRMHumanBoneName): THREE.Object3D {
  const node = vrm.humanoid.getNormalizedBoneNode(name);
  if (node === null) throw new Error(`VRM 에 ${name} 뼈가 없습니다`);
  return node;
}
