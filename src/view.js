import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
export function viewport(el) {
  let renderer = new T.WebGLRenderer({
    alpha: true,
    antialias: true,
    preserveDrawingBuffer: true,
  });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.localClippingEnabled = true;
  el.append(renderer.domElement);
  let scene = new T.Scene(),
    light = new T.DirectionalLight(0xfff7e2, 2.6),
    rim = new T.DirectionalLight(0xc5eaff, 2),
    group = new T.Group();
  light.position.set(2, 6, 3);
  rim.position.set(-3, 1, -3);
  scene.add(light, rim, new T.HemisphereLight(0xffffff, 0xb4cfce, 1.55), group);
  let cam,
    controls,
    w,
    h,
    p,
    r,
    scale,
    options = { reference: true, cut: 100, lighting: 2.6 },
    render = () => renderer.render(scene, cam);
  function resize() {
    w = el.clientWidth || 1;
    h = el.clientHeight || 1;
    renderer.setSize(w, h);
    if (!cam || !p) return;
    scale = Math.max(
      (p.l * 1.35) / (w / h),
      p.l * 0.59 + p.d * 0.96,
      (p.d * 1.9) / (w / h),
      p.d * 1.9,
      ...r.parts.map(
        (a) =>
          Math.max(Math.abs(a.hi[0]), Math.abs(a.lo[0])) *
          2.45 *
          Math.max(1, h / w),
      ),
    );
    if (options.explode && r.parts.length > 1)
      scale = Math.max(
        scale,
        (p.l * 2.94 * h) / w,
        p.l * 1.55 + p.d * 0.52,
        p.d * 2.55,
      );
    if (cam.isOrthographicCamera)
      Object.assign(cam, {
        left: (-scale * w) / h / 2,
        right: (scale * w) / h / 2,
        top: scale / 2,
        bottom: -scale / 2,
      });
    else cam.aspect = w / h;
    cam.updateProjectionMatrix();
    render();
  }
  function fit(view = 'Iso') {
    controls?.dispose();
    cam = options.perspective
      ? new T.PerspectiveCamera(34, 1, 0.1, 4000)
      : new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 4000);
    controls = new OrbitControls(cam, renderer.domElement);
    controls.addEventListener('change', render);
    resize();
    let dir = {
      Iso: [-0.62, 0.61, 1],
      Front: [-1, 0, 0],
      Rear: [1, 0, 0],
      Left: [0, 0, 1],
      Right: [0, 0, -1],
      Top: [0, 1, 0.001],
      Bottom: [0, -1, 0.001],
    }[view];
    cam.position
      .set(...dir)
      .normalize()
      .multiplyScalar(scale * 1.8);
    controls.update();
    render();
  }
  function show(project, result, reset) {
    p = project;
    r = result;
    for (let item of group.children) {
      item.geometry.dispose();
      item.material.dispose();
    }
    group.clear();
    group.rotation.y = PI2;
    light.intensity = options.lighting;
    let clip = new T.Plane(
      new T.Vector3(-1, 0, 0),
      (options.cut / 100 - 0.5) * p.l,
    );
    [...r.parts, r.reference].forEach(({ v, f, name }, i) => {
      let ref = name === 'Reference';
      if ((ref && (!options.reference || (options.explode && r.parts.length>1))) || (!ref && options['hide' + i])) return;
      let geo = new T.BufferGeometry();
      geo.setAttribute('position', new T.BufferAttribute(v, 3));
      geo.setIndex(new T.BufferAttribute(f, 1));
      geo.computeVertexNormals();
      let mat = new T.MeshStandardMaterial({
        color: ref ? '#e9a135' : i ? p.insert : p.color,
        roughness: 0.53,
        metalness: 0.08,
        transparent: ref || !!options.glass,
        opacity: ref ? 0.72 : options.glass ? 0.42 : 1,
        side: T.DoubleSide,
        wireframe: !!options.wire && !ref,
        clippingPlanes: options.cut < 100 && !ref ? [clip] : [],
      });
      let obj = new T.Mesh(geo, mat);
      obj.position.z = -p.l / 2;
      if (options.explode && r.parts.length > 1 && !ref) {
        if (['Upper', 'Lower'].includes(name))
          obj.position.y = (i ? -1 : 1) * p.d * 0.48;
        else obj.position.z += (i ? -1 : 1) * (p.l * 0.64 + 5);
      }
      group.add(obj);
    });
    if (options.handModel && !options.explode) {
      for (let i = 0; i < 5; i++) {
        let thumb = i === 4;
        let geom = new T.TorusGeometry(
          p.d / 2 + 5,
          Math.min(7, p.spacing * 0.32),
          12,
          44,
          thumb ? 1.9 : 3.95,
        );
        let finger = new T.Mesh(
          geom,
          new T.MeshStandardMaterial({
            color: 0xc99e78,
            transparent: true,
            opacity: 0.45,
          }),
        );
        finger.rotation.z = thumb ? (p.hand === 'Left' ? 2.4 : -0.62) : 0.92;
        finger.position.z = thumb
          ? p.l * (p.thumbAt / 100 - 0.5)
          : (i - 1.5) * Math.min(p.spacing, p.l / 4);
        group.add(finger);
      }
    }
    if (reset || !cam) fit();
    else resize();
  }
  const PI2 = Math.PI / 2;
  new ResizeObserver(resize).observe(el);
  return {
    show,
    fit,
    change(o) {
      Object.assign(options, o);
      if (r) show(p, r, o.perspective !== undefined || o.explode !== undefined);
    },
    zoom(f) {
      if (cam.isOrthographicCamera) cam.zoom *= f;
      else cam.position.multiplyScalar(1 / f);
      cam.updateProjectionMatrix();
      render();
    },
    png() {
      render();
      return renderer.domElement.toDataURL();
    },
  };
}
