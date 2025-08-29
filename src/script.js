/* Robust initializer for the page — if any scene errors, preloader still hides after fallback */
(function () {
  const select = (s) => document.querySelector(s);
  const selectAll = (s) => Array.from(document.querySelectorAll(s));
  const preloader = select("#preloader");
  const hidePreloader = () => {
    gsap.to(preloader, {
      autoAlpha: 0,
      duration: 0.6,
      ease: "power2.out",
      onComplete: () => {
        preloader.style.display = "none";
      },
    });
  };

  // simple promise wrapper for init tasks
  const inits = [];

  // Lottie CTA
  inits.push(
    new Promise((res) => {
      try {
        lottie.loadAnimation({
          container: select("#cta-lottie"),
          renderer: "svg",
          loop: true,
          autoplay: true,
          path: "https://assets6.lottiefiles.com/packages/lf20_7wwm6c7p.json",
        });
      } catch (e) {
        console.warn("Lottie failed", e);
      }
      res();
    })
  );

  // Preloader canvas spinning cube (visual only)
  inits.push(
    new Promise((res) => {
      try {
        const canvas = select("#preload-canvas");
        const renderer = new THREE.WebGLRenderer({
          canvas,
          antialias: true,
          alpha: true,
        });
        renderer.setSize(160, 160);
        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 10);
        camera.position.z = 2.8;
        const cube = new THREE.Mesh(
          new THREE.BoxGeometry(1, 1, 1),
          new THREE.MeshStandardMaterial({
            color: 0x59f3ff,
            metalness: 0.2,
            roughness: 0.3,
          })
        );
        scene.add(cube);
        scene.add(new THREE.HemisphereLight(0xffffff, 0x111133, 1.2));
        let a = 0;
        const t = () => {
          a += 0.02;
          cube.rotation.x += 0.02;
          cube.rotation.y += 0.03;
          renderer.render(scene, camera);
          requestAnimationFrame(t);
        };
        t();
      } catch (e) {
        console.warn("preloader canvas failed", e);
      }
      // don't block main load; resolve quickly
      res();
    })
  );

  // HERO - torus knot + particles (Three.js)
  inits.push(
    new Promise((res) => {
      try {
        const canvas = select("#hero-canvas");
        if (!canvas) return res();
        const renderer = new THREE.WebGLRenderer({
          canvas,
          antialias: true,
          alpha: true,
        });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(
          60,
          innerWidth / innerHeight,
          0.1,
          100
        );
        camera.position.set(0, 0, 6);
        function onResize() {
          const w = canvas.clientWidth,
            h = canvas.clientHeight;
          renderer.setSize(w, h, false);
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
        }
        onResize();
        addEventListener("resize", onResize);

        const knot = new THREE.Mesh(
          new THREE.TorusKnotGeometry(1.2, 0.36, 160, 24),
          new THREE.MeshStandardMaterial({
            color: 0x9b87f5,
            metalness: 0.6,
            roughness: 0.2,
            emissive: 0x221133,
            emissiveIntensity: 0.6,
          })
        );
        scene.add(knot);
        scene.add(new THREE.AmbientLight(0x8899ff, 0.8));
        const dir = new THREE.DirectionalLight(0xffffff, 1.2);
        dir.position.set(5, 5, 5);
        scene.add(dir);

        const count = 800;
        const pos = new Float32Array(count * 3);
        for (let i = 0; i < pos.length; i++)
          pos[i] = (Math.random() - 0.5) * 30;
        const pgeo = new THREE.BufferGeometry();
        pgeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
        const pmat = new THREE.PointsMaterial({
          color: 0x59f3ff,
          size: 0.04,
          transparent: true,
          opacity: 0.75,
        });
        const points = new THREE.Points(pgeo, pmat);
        scene.add(points);

        let mx = 0,
          my = 0;
        addEventListener("mousemove", (e) => {
          mx = (e.clientX / innerWidth - 0.5) * 2;
          my = (e.clientY / innerHeight - 0.5) * 2;
        });
        (function tick() {
          // 2x speed rotations
          knot.rotation.y += 0.008; // was 0.005
          knot.rotation.x += 0.004; // was 0.002
          points.rotation.y -= 0.0008; // was 0.0008

          // faster camera motion
          camera.position.x += (mx * 10 - camera.position.x) * 0.8; // was 0.04
          camera.position.y += (-my * 10 - camera.position.y) * 0.8; // was 0.04

          camera.lookAt(0, 0, 0);
          renderer.render(scene, camera);
          requestAnimationFrame(tick);
        })();

        // intro animation via GSAP
        gsap
          .timeline({ defaults: { ease: "power3.out" } })
          .to("#title", {
            autoAlpha: 1,
            y: 0,
            duration: 0.8,
            startAt: { y: 30 },
          })
          .to(
            "#subtitle",
            { autoAlpha: 1, y: 0, duration: 0.8, startAt: { y: 20 } },
            "-=.4"
          );
      } catch (e) {
        console.error("hero init error", e);
      }
      // resolve quickly to avoid blocking
      res();
    })
  );

  // ABOUT avatar & background particles
  inits.push(
    new Promise((res) => {
      try {
        const bgCanvas = select("#about-bg");
        if (bgCanvas) {
          const ctx = bgCanvas.getContext("2d");
          const P = 40;
          const parts = Array.from({ length: P }, () => ({
            x: Math.random() * innerWidth,
            y: Math.random() * 400,
            s: Math.random() * 2 + 0.6,
            v: Math.random() * 0.4 + 0.2,
          }));
          function draw() {
            const r = bgCanvas.getBoundingClientRect();
            bgCanvas.width = r.width;
            bgCanvas.height = r.height;
            ctx.clearRect(0, 0, r.width, r.height);
            ctx.fillStyle = "rgba(89,243,255,0.05)";
            parts.forEach((p) => {
              p.y += p.v;
              if (p.y > r.height) p.y = -10;
              ctx.beginPath();
              ctx.arc(p.x, p.y, p.s, 0, Math.PI * 2);
              ctx.fill();
            });
            requestAnimationFrame(draw);
          }
          draw();
        }

        const avCanvas = select("#avatar-canvas");
        if (avCanvas) {
          const renderer = new THREE.WebGLRenderer({
            canvas: avCanvas,
            antialias: true,
            alpha: true,
          });
          const scene = new THREE.Scene();
          const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 100);
          camera.position.z = 3.5;
          function resize() {
            const r = avCanvas.getBoundingClientRect();
            renderer.setSize(r.width, r.height, false);
            camera.aspect = r.width / r.height;
            camera.updateProjectionMatrix();
          }
          resize();
          addEventListener("resize", resize);
          const sphere = new THREE.Mesh(
            new THREE.IcosahedronGeometry(1.1, 3),
            new THREE.MeshStandardMaterial({
              color: 0x59f3ff,
              metalness: 0.6,
              roughness: 0.15,
              emissive: 0x0b0f17,
              emissiveIntensity: 0.4,
            })
          );
          scene.add(sphere);
          scene.add(new THREE.HemisphereLight(0xffffff, 0x111122, 1.2));
          const pl = new THREE.PointLight(0x9b87f5, 20, 6);
          pl.position.set(2, 2, 2);
          scene.add(pl);
          let t = 0,
            cx = 0,
            cy = 0;
          avCanvas.addEventListener("mousemove", (e) => {
            const r = avCanvas.getBoundingClientRect();
            cx = (e.clientX - r.left) / r.width - 0.5;
            cy = (e.clientY - r.top) / r.height - 0.5;
          });
          (function tick() {
            t += 0.01;
            sphere.rotation.x += 0.004;
            sphere.rotation.y += 0.006;
            sphere.position.y = Math.sin(t) * 0.08;
            camera.position.x += (cx * 0.8 - camera.position.x) * 0.08;
            camera.position.y += (-cy * 0.6 - camera.position.y) * 0.08;
            camera.lookAt(0, 0, 0);
            renderer.render(scene, camera);
            requestAnimationFrame(tick);
          })();
        }
      } catch (e) {
        console.warn("about init failed", e);
      }
      res();
    })
  );

  // PROJECT CARDS tilt & modal
  inits.push(
    new Promise((res) => {
      try {
        const cards = selectAll(".project-card");
        cards.forEach((card) => {
          const rect = () => card.getBoundingClientRect();
          card.addEventListener("mousemove", (e) => {
            const r = rect();
            const x = (e.clientX - r.left) / r.width - 0.5;
            const y = (e.clientY - r.top) / r.height - 0.5;
            card.style.transform = `rotateX(${-y * 6}deg) rotateY(${
              x * 8
            }deg) translateZ(0)`;
          });
          card.addEventListener(
            "mouseleave",
            () => (card.style.transform = "")
          );
          card.addEventListener("click", () => openProject(card.dataset));
        });

        const modal = document.createElement("div");
        modal.className = "modal";
        modal.innerHTML = `<div class="modal-card"><div class="flex items-center justify-between px-6 py-4 border-b border-white/10"><div id="m-title" class="font-semibold"></div><button id="m-close" class="px-3 py-1 rounded-lg bg-white/5 border border-white/10">Close</button></div><div class="grid md:grid-cols-2 gap-0"><canvas id="m-canvas" class="w-full h-[340px] md:h-[420px] bg-black/20"></canvas><div class="p-6"><p id="m-desc" class="text-[#bcd8ff]/80"></p><a id="m-link" target="_blank" rel="noopener" class="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-white/10 bg-white/5">Live Demo ↗</a></div></div></div>`;
        document.body.appendChild(modal);
        select("#m-close")?.addEventListener("click", () =>
          modal.classList.remove("active")
        );

        window.openProject = function ({ title, img, url }) {
          select("#m-title").textContent = title || "Preview";
          select("#m-link").href = url || "#";
          select("#m-desc").textContent = "Interactive preview.";
          modal.classList.add("active");
          // simple preview canvas with image
          try {
            const canvas = select("#m-canvas");
            const renderer = new THREE.WebGLRenderer({
              canvas,
              antialias: true,
              alpha: true,
            });
            const scene = new THREE.Scene();
            const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 100);
            camera.position.z = 3.2;
            function resize() {
              const r = canvas.getBoundingClientRect();
              renderer.setSize(r.width, r.height, false);
              camera.aspect = r.width / r.height;
              camera.updateProjectionMatrix();
            }
            resize();
            addEventListener("resize", resize);
            const tex = new THREE.TextureLoader().load(img || "");
            const plane = new THREE.Mesh(
              new THREE.PlaneGeometry(2.4, 1.5),
              new THREE.MeshBasicMaterial({ map: tex })
            );
            const frame = new THREE.Mesh(
              new THREE.PlaneGeometry(2.5, 1.6),
              new THREE.MeshBasicMaterial({
                color: 0x59f3ff,
                wireframe: true,
              })
            );
            scene.add(plane);
            scene.add(frame);
            const light = new THREE.PointLight(0x9b87f5, 5, 10);
            light.position.set(2, 2, 3);
            scene.add(light);
            let alive = true;
            (function tick() {
              if (!alive) return;
              plane.rotation.y += 0.008;
              frame.rotation.y += 0.008;
              renderer.render(scene, camera);
              requestAnimationFrame(tick);
            })();
            modal.addEventListener("click", (e) => {
              if (e.target === modal) {
                modal.classList.remove("active");
                alive = false;
              }
            });
            select("#m-close").onclick = () => {
              modal.classList.remove("active");
              alive = false;
            };
          } catch (e) {
            console.warn("project preview error", e);
          }
        };
      } catch (e) {
        console.warn("project init failed", e);
      }
      res();
    })
  );

  // ARTWORK horizontal scroll (GSAP)
  inits.push(
    new Promise((res) => {
      try {
        const track = select("#art-track");
        const pin = select("#art-pin");
        ScrollTrigger.matchMedia({
          "(min-width:640px)": function () {
            const totalW = () => track.scrollWidth - innerWidth + 32;
            const tl = gsap.timeline({
              scrollTrigger: {
                trigger: pin,
                start: "top top",
                end: () => `+=${totalW()}`,
                scrub: 1,
                pin: true,
              },
            });
            tl.to(track, { x: () => -totalW(), ease: "none" });
            gsap.utils.toArray(".frame").forEach((f) =>
              gsap.fromTo(
                f,
                { scale: 0.95, opacity: 0.75 },
                {
                  scale: 1,
                  opacity: 1,
                  scrollTrigger: {
                    trigger: f,
                    containerAnimation: tl,
                    start: "left center",
                    end: "right center",
                    scrub: true,
                  },
                }
              )
            );
          },
        });
      } catch (e) {
        console.warn("artwork init failed", e);
      }
      res();
    })
  );

  // SKILLS sphere + counters
  inits.push(
    new Promise((res) => {
      try {
        const canvas = select("#sphere-canvas");
        const renderer = new THREE.WebGLRenderer({
          canvas,
          antialias: true,
          alpha: true,
        });
        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(40, 1, 2, 100);
        camera.position.z = 20;

        function resize() {
          const r = canvas.getBoundingClientRect();
          renderer.setSize(r.width, r.height, false);
          camera.aspect = r.width / r.height;
          camera.updateProjectionMatrix();
        }
        resize();
        addEventListener("resize", resize);

        scene.add(new THREE.AmbientLight(0xffffff, 1));

        const urls = [
          "https://cdn.jsdelivr.net/gh/devicons/devicon/icons/html5/html5-plain.svg",
          "https://cdn.jsdelivr.net/gh/devicons/devicon/icons/react/react-original.svg",
          "https://cdn.jsdelivr.net/gh/devicons/devicon/icons/css3/css3-plain.svg",
          "https://cdn.jsdelivr.net/gh/devicons/devicon/icons/javascript/javascript-original.svg",
          "https://cdn.jsdelivr.net/gh/devicons/devicon/icons/angular/angular-original.svg",
          "https://cdn.jsdelivr.net/gh/devicons/devicon/icons/nestjs/nestjs-original.svg",
          "https://cdn.jsdelivr.net/gh/devicons/devicon/icons/typescript/typescript-original.svg",
          "https://cdn.jsdelivr.net/gh/devicons/devicon/icons/postgresql/postgresql-plain.svg",
          "https://cdn.jsdelivr.net/gh/devicons/devicon/icons/mongodb/mongodb-plain.svg",
          "https://cdn.jsdelivr.net/gh/devicons/devicon/icons/docker/docker-plain.svg",
          "https://cdn.jsdelivr.net/gh/devicons/devicon/icons/git/git-original.svg",
          "https://cdn.jsdelivr.net/gh/devicons/devicon/icons/github/github-original.svg",
          "https://cdn.jsdelivr.net/gh/devicons/devicon/icons/netlify/netlify-original.svg",
          "https://cdn.jsdelivr.net/gh/devicons/devicon/icons/linkedin/linkedin-original.svg",
        ];

        const group = new THREE.Group();
        scene.add(group);
        group.scale.set(3.5, 3.5, 4.5);

        const R = 6; // boundary box
        const sprites = [];

        urls.forEach((u) => {
          const tex = new THREE.TextureLoader().load(u);
          const mat = new THREE.SpriteMaterial({
            map: tex,
            transparent: true,
            depthWrite: false,
          });
          const s = new THREE.Sprite(mat);
          s.scale.set(1.2, 1.2, 1);

          // random start pos inside cube
          s.position.set(
            (Math.random() - 0.5) * R * 2,
            (Math.random() - 0.5) * R * 2,
            (Math.random() - 0.5) * R * 2
          );

          // random velocity
          s.userData.vx = (Math.random() - 0.2) * 0.2;
          s.userData.vy = (Math.random() - 0.2) * 0.2;
          s.userData.vz = (Math.random() - 0.2) * 0.2;

          group.add(s);
          sprites.push(s);
        });

        const ray = new THREE.Raycaster();
        const mouse = new THREE.Vector2();
        canvas.addEventListener("mousemove", (e) => {
          const r = canvas.getBoundingClientRect();
          mouse.x = ((e.clientX - r.left) / r.width) * 2 - 1;
          mouse.y = -((e.clientY - r.top) / r.height) * 2 + 1;
        });

        (function tick() {
          // update each sprite
          sprites.forEach((s) => {
            s.position.x += s.userData.vx;
            s.position.y += s.userData.vy;
            s.position.z += s.userData.vz;

            // bounce inside box
            if (Math.abs(s.position.x) > R) s.userData.vx *= -1;
            if (Math.abs(s.position.y) > R) s.userData.vy *= -1;
            if (Math.abs(s.position.z) > R) s.userData.vz *= -1;

            // idle "wiggle" rotation
            s.material.rotation += 0.01;
          });

          // mouse hover highlight
          ray.setFromCamera(mouse, camera);
          const inter = ray.intersectObjects(sprites);
          sprites.forEach((s) => (s.material.opacity = 27));
          if (inter[0]) inter[0].object.material.opacity = 1.2;

          renderer.render(scene, camera);
          requestAnimationFrame(tick);
        })();
        // counters (GSAP)
        [
          { el: "#years", end: 2 },
          { el: "#projectsNum", end: 32 },
          { el: "#clients", end: 18 },
        ].forEach(({ el, end }) => {
          gsap.fromTo(
            el,
            { innerText: 0 },
            {
              innerText: end,
              duration: 1.6,
              ease: "power2.out",
              snap: { innerText: 1 },
              scrollTrigger: { trigger: el, start: "top 90%" },
            }
          );
        });
      } catch (e) {
        console.warn("sphere init failed", e);
      }
      res();
    })
  );

  // CONTACT nebula shader (simple shader)
  inits.push(
    new Promise((res) => {
      try {
        const canvas = select("#nebula-canvas");
        if (!canvas) return res();
        const renderer = new THREE.WebGLRenderer({
          canvas,
          antialias: true,
        });
        const scene = new THREE.Scene();
        const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
        const quad = new THREE.Mesh(
          new THREE.PlaneGeometry(2, 2),
          new THREE.ShaderMaterial({
            uniforms: {
              uTime: { value: 0 },
              uColorA: { value: new THREE.Color("#0b0f17") },
              uColorB: { value: new THREE.Color("#1d2540") },
              uAccent: { value: new THREE.Color("#59f3ff") },
            },
            vertexShader:
              "varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position,1.0); }",
            fragmentShader: `precision highp float; varying vec2 vUv; uniform float uTime; uniform vec3 uColorA; uniform vec3 uColorB; uniform vec3 uAccent;
      float n(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      float fbm(vec2 p){ float v=0.0; float a=0.5; for(int i=0;i<5;i++){ v+=a*n(p); p*=2.0; a*=0.5;} return v;}
      void main(){ vec2 uv = vUv*2.0; float f = fbm(uv + uTime*0.02); vec3 col = mix(uColorA,uColorB,f); float g = smoothstep(0.75,1.0,f); col += uAccent * g * 0.06; gl_FragColor = vec4(col,1.0); }`,
          })
        );
        scene.add(quad);
        function resize() {
          const r = canvas.getBoundingClientRect();
          renderer.setSize(r.width, r.height, false);
        }
        resize();
        addEventListener("resize", resize);
        (function tick() {
          quad.material.uniforms.uTime.value += 0.5;
          renderer.render(scene, camera);
          requestAnimationFrame(tick);
        })();
      } catch (e) {
        console.warn("nebula init failed", e);
      }
      res();
    })
  );

  // BACK TO TOP and small UI wiring
  inits.push(
    new Promise((res) => {
      try {
        const toTop = select("#toTop");
        ScrollTrigger.create({
          start: 400,
          onEnter() {
            toTop.classList.add("show");
            toTop.classList.remove("hidden");
          },
          onLeaveBack() {
            toTop.classList.remove("show");
          },
        });
        toTop.addEventListener("click", () => {
          lenis.scrollTo(0);
        });
        select("#year").textContent = new Date().getFullYear();
        // mark float inputs filled
        selectAll(".float-input").forEach((w) => {
          const i = w.querySelector("input,textarea");
          const update = () => w.classList.toggle("filled", !!i.value);
          ["input", "blur", "change"].forEach((ev) =>
            i.addEventListener(ev, update)
          );
          update();
        });
      } catch (e) {
        console.warn("ui wiring failed", e);
      }
      res();
    })
  );

  // Lenis smooth scroll + update ScrollTrigger
  inits.push(
    new Promise((res) => {
      try {
        window.lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
        function raf(t) {
          lenis.raf(t);
          requestAnimationFrame(raf);
        }
        requestAnimationFrame(raf);
        lenis.on("scroll", ScrollTrigger.update);
      } catch (e) {
        console.warn("lenis init failed", e);
      }
      res();
    })
  );

  // final: wait for either window.load + all inits or a 3s fallback
  Promise.race([
    new Promise((r) => window.addEventListener("load", r)),
    new Promise((r) => setTimeout(r, 1500)),
  ])
    .then(() => Promise.all(inits))
    .then(() => {
      // small delay so users see pleasant fade
      setTimeout(hidePreloader, 350);
    })
    .catch((err) => {
      console.error("initialization error", err);
      hidePreloader(); // ensure preloader not stuck
    });

  // global error handler to reveal console on fatal errors
  window.addEventListener("error", (e) => {
    console.error("Runtime error", e.error || e.message);
    // still hide preloader so user sees error in console
    hidePreloader();
  });
})();
