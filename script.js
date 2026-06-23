// 1. WebGL Ambient Fluid Shader Engine
(function() {
    const canvas = document.getElementById('shader-canvas');
    function syncSize() {
        const w = window.innerWidth;
        const h = window.innerHeight;
        if (canvas.width !== w || canvas.height !== h) {
            canvas.width = w;
            canvas.height = h;
        }
    }
    window.addEventListener('resize', syncSize);
    syncSize();

    const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
    if (!gl) return;

    const vs = `
        attribute vec2 position;
        varying vec2 v_uv;
        void main() {
            v_uv = position * 0.5 + 0.5;
            gl_Position = vec4(position, 0.0, 1.0);
        }
    `;
    const fs = `
        precision highp float;
        varying vec2 v_uv;
        uniform float u_time;
        uniform vec2 u_mouse;

        void main() {
            vec2 uv = v_uv;
            float t = u_time * 0.3;
            
            float wave1 = sin(uv.x * 2.5 + t) * 0.5 + 0.5;
            float wave2 = sin(uv.y * 3.0 - t * 1.2) * 0.5 + 0.5;
            float wave3 = sin((uv.x + uv.y) * 1.8 + t * 0.8) * 0.5 + 0.5;
            
            vec3 col1 = vec3(0.02, 0.45, 0.55); 
            vec3 col2 = vec3(0.25, 0.1, 0.45); 
            vec3 col3 = vec3(0.06, 0.06, 0.08); 
            
            vec3 mixColor = mix(col1, col2, wave1 * wave2);
            mixColor = mix(mixColor, col3, wave3 * 0.5);
            
            float d = length(uv - u_mouse);
            float glow = 0.03 / (d + 0.15);
            mixColor += col1 * glow;
            
            gl_FragColor = vec4(mixColor * 0.65, 1.0);
        }
    `;

    function createShader(type, src) {
        const s = gl.createShader(type);
        gl.shaderSource(s, src);
        gl.compileShader(s);
        return s;
    }

    const prog = gl.createProgram();
    gl.attachShader(prog, createShader(gl.VERTEX_SHADER, vs));
    gl.attachShader(prog, createShader(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(prog);
    gl.useProgram(prog);

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 1,-1, -1,1, 1,1]), gl.STATIC_DRAW);

    const posLoc = gl.getAttribLocation(prog, 'position');
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

    const uTime = gl.getUniformLocation(prog, 'u_time');
    const uMouse = gl.getUniformLocation(prog, 'u_mouse');

    let targetMouse = { x: 0.5, y: 0.5 };
    let currentMouse = { x: 0.5, y: 0.5 };

    window.addEventListener('mousemove', (e) => {
        targetMouse.x = e.clientX / window.innerWidth;
        targetMouse.y = 1.0 - (e.clientY / window.innerHeight);
    });

    function render(t) {
        currentMouse.x += (targetMouse.x - currentMouse.x) * 0.08;
        currentMouse.y += (targetMouse.y - currentMouse.y) * 0.08;
        
        gl.viewport(0, 0, canvas.width, canvas.height);
        if (uTime) gl.uniform1f(uTime, t * 0.001);
        if (uMouse) gl.uniform2f(uMouse, currentMouse.x, currentMouse.y);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        requestAnimationFrame(render);
    }
    requestAnimationFrame(render);
})();

// 2. Dual Interaction Horizontal Stream Carousel (Gestures & Wheels)
const track = document.querySelector('.carousel-container');
let isDown = false;
let startX, scrollLeft;

track.addEventListener('wheel', (e) => {
    if (e.deltaY !== 0) {
        e.preventDefault();
        track.scrollLeft += e.deltaY * 0.8;
    }
});

track.addEventListener('mousedown', (e) => {
    isDown = true;
    track.classList.add('active');
    startX = e.pageX - track.offsetLeft;
    scrollLeft = track.scrollLeft;
});
track.addEventListener('mouseleave', () => { isDown = false; });
track.addEventListener('mouseup', () => { isDown = false; });
track.addEventListener('mousemove', (e) => {
    if(!isDown) return;
    e.preventDefault();
    const x = e.pageX - track.offsetLeft;
    const walk = (x - startX) * 1.5;
    track.scrollLeft = scrollLeft - walk;
});

// 3. Fluid Responsive Mouse-Parallax Transformations
document.addEventListener('mousemove', (e) => {
    const x = (e.clientX / window.innerWidth) - 0.5;
    const y = (e.clientY / window.innerHeight) - 0.5;
    
    const cards = document.querySelectorAll('.glass-card');
    cards.forEach((card, idx) => {
        const intensity = 12 + (idx * 6);
        card.style.setProperty('--tx', `${x * intensity}px`);
        card.style.setProperty('--ty', `${y * intensity}px`);
    });
});