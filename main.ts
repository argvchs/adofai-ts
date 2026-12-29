import {
    createAddDecoration,
    createMoveDecorations,
    createRepeatEvents,
    readLevel,
    writeLevel,
} from "./src";
const level = readLevel("public/template.adofai");
const { settings, actions, decorations } = level;
export type Vec2 = [number, number];
export type Vec3 = [number, number, number];
function add(u: Vec3, v: Vec3): Vec3 {
    return [u[0] + v[0], u[1] + v[1], u[2] + v[2]];
}
function neg(u: Vec3): Vec3 {
    return [-u[0], -u[1], -u[2]];
}
function sub(u: Vec3, v: Vec3): Vec3 {
    return [u[0] - v[0], u[1] - v[1], u[2] - v[2]];
}
function mul(u: Vec3, k: number): Vec3 {
    return [u[0] * k, u[1] * k, u[2] * k];
}
function div(u: Vec3, k: number): Vec3 {
    return [u[0] / k, u[1] / k, u[2] / k];
}
function dot(u: Vec3, v: Vec3) {
    return u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
}
function cross(u: Vec3, v: Vec3): Vec3 {
    return [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
}
function len2(u: Vec3) {
    return u[0] * u[0] + u[1] * u[1] + u[2] * u[2];
}
function normalize(u: Vec3): Vec3 {
    const l2 = len2(u);
    return l2 ? div(u, Math.sqrt(l2)) : [0, 0, 0];
}
function rotate(u: Vec3, v: Vec3): Vec3 {
    const a2 = len2(u);
    if (!a2) return [...v];
    const a = Math.sqrt(a2);
    const w = div(u, a);
    const k = mul(w, dot(w, v));
    return add(k, add(mul(sub(v, k), Math.cos(a)), mul(cross(w, v), Math.sin(a))));
}
function rand3(): Vec3 {
    let w: Vec3, l2;
    do {
        w = [Math.random() * 2 - 1, Math.random() * 2 - 1, Math.random() * 2 - 1];
        l2 = len2(w);
    } while (l2 >= 1 || !l2);
    return div(w, Math.sqrt(l2));
}
function cube(): Vec3[] {
    return [
        [1, 1, 1],
        [1, 1, -1],
        [1, -1, 1],
        [1, -1, -1],
        [-1, 1, 1],
        [-1, 1, -1],
        [-1, -1, 1],
        [-1, -1, -1],
    ];
}
function cube_subdivision(n: number): Vec3[] {
    const result = cube();
    for (let i = 0; i < 3; i++)
        for (let j of [-1, 1]) {
            const a: Vec3 = [0, 0, 0];
            a[i] = j;
            for (let k of [-1, 1]) {
                a[(i + 1) % 3] = k;
                for (let l = 0; l < n; l++) {
                    a[(i + 2) % 3] = -1 + (2 * (l + 1)) / (n + 1);
                    result.push([...a]);
                }
            }
        }
    return result;
}
function tetrahedron(): Vec3[] {
    return [
        [1, 1, 1],
        [1, -1, -1],
        [-1, 1, -1],
        [-1, -1, 1],
    ];
}
function tetrahedron_subdivision(n: number): Vec3[] {
    const result = tetrahedron();
    for (let i = 0; i < 4; i++)
        for (let j = i + 1; j < 4; j++)
            for (let k = 0; k < n; k++)
                result.push(add(result[i]!, mul(sub(result[j]!, result[i]!), (k + 1) / (n + 1))));
    return result;
}
function cross_subdivision(n: number): Vec3[] {
    const result: Vec3[] = [];
    if (n % 2) result.push([0, 0, 0]);
    for (let i = 0; i < 3; i++) {
        const a: Vec3 = [0, 0, 0];
        for (let j = 0; j < n + 2; j++) {
            if (j * 2 === n + 1) continue;
            a[i] = -1 + (2 * j) / (n + 1);
            result.push([...a]);
        }
    }
    return result;
}
function random_walk(n: number, m: number): Vec3[] {
    const result: Vec3[] = [[0, 0, 0]];
    const a = 0.2;
    const l = 0.5;
    for (let i = 0; i < m; i++) {
        let p: Vec3 = [0, 0, 0];
        let v = rand3();
        for (let j = 0; j < n; j++) {
            v = rotate(mul(rand3(), a), v);
            p = add(p, mul(v, l));
            result.push(p);
        }
    }
    return result;
}
// const vertices = random_walk(4, 10);
// const vertices = cube_subdivision(4);
const vertices = tetrahedron_subdivision(4);
const n = vertices.length;
for (let i = 0; i < n; i++)
    decorations.push(
        createAddDecoration({
            visible: false,
            tag: `a${i}`,
            decorationImage: "2.png",
            relativeTo: "Global",
            scale: [1, 1],
        }),
        // createAddDecoration({
        //     visible: false,
        //     tag: `b${i}`,
        //     decorationImage: "3.png",
        //     relativeTo: "Global",
        //     scale: [100, 100],
        // }),
    );
function to_camera(u: Vec3): Vec2 {
    const d = 4;
    const s = 4;
    return [(u[0] / (u[2] + d)) * s, (u[1] / (u[2] + d)) * s];
}
function to_camera_scale(u: Vec3): Vec2 {
    const d = 4;
    const s = 25;
    return [s / (u[2] + d), s / (u[2] + d)];
}
const bpm = settings.bpm;
const duration = 32;
const fps = 10;
const bps = bpm / 60;
const aps = bps * 180;
const frame_count = (duration / bps) * fps;
const dt = 1 / fps;
const a = 4;
const f = 1;
let w: Vec3 = [0, 0, 0];
let ex: Vec3 = [1, 0, 0];
let ey: Vec3 = [0, 1, 0];
let ez: Vec3 = [0, 0, 1];
for (let i = 0; i < frame_count; i++) {
    w = add(w, mul(rand3(), a * Math.sqrt(dt)));
    w = mul(w, 1 - f * dt);
    ex = rotate(mul(w, dt), ex);
    ey = rotate(mul(w, dt), ey);
    ez = cross(ex, ey);
    for (let j = 0; j < n; j++) {
        const [x, y, z] = vertices[j]!;
        const v = add(add(mul(ex, x), mul(ey, y)), mul(ez, z));
        actions.push(
            createMoveDecorations({
                floor: 1,
                duration: dt * bps,
                visible: true,
                tag: `a${j}`,
                positionOffset: to_camera(v),
                scale: to_camera_scale(v),
                angleOffset: i * dt * aps,
                eventTag: "e",
            }),
            // createMoveDecorations({
            //     floor: 1,
            //     duration: dt * bps,
            //     visible: true,
            //     tag: `b${j}`,
            //     positionOffset: to_camera(v),
            //     angleOffset: i * dt * aps,
            //     eventTag: "e",
            // }),
        );
    }
}
actions.push(
    createRepeatEvents({
        floor: 1,
        repetitions: 1,
        interval: duration,
        tag: "e",
    }),
);
writeLevel("public/level.adofai", level);
