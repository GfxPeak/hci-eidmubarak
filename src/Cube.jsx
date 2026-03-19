import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

const Cube = () => {
  const mountRef = useRef(null);
  const [uiHealth, setUiHealth] = useState(100); 
  const healthRef = useRef(100); 
  const isOpenRef = useRef(false);
  const moonsRef = useRef([]);
  const cubeGroupRef = useRef(new THREE.Group());

  useEffect(() => {
    if (mountRef.current) mountRef.current.innerHTML = "";
    
    const scene = new THREE.Scene();
    const loader = new THREE.TextureLoader();

    loader.load('/background.jpg', (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      scene.background = tex;
    });

    const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.outputColorSpace = THREE.SRGBColorSpace; 
    mountRef.current.appendChild(renderer.domElement);

    const listener = new THREE.AudioListener();
    camera.add(listener);

    const audioLoader = new THREE.AudioLoader();
    
    const shootSound = new THREE.Audio(listener);
    audioLoader.load('/shoot.mp3', (buffer) => {
      shootSound.setBuffer(buffer);
      shootSound.setVolume(0.5);
    });

    const victorySound = new THREE.Audio(listener);
    audioLoader.load('/victory.mp3', (buffer) => {
      victorySound.setBuffer(buffer);
      victorySound.setVolume(0.8);
    });

    scene.add(cubeGroupRef.current);
    const cubeTex = loader.load('/texture.jpg', (t) => {
      t.colorSpace = THREE.SRGBColorSpace;
    });
    
    const brightMat = new THREE.MeshBasicMaterial({ 
      map: cubeTex, 
      side: THREE.DoubleSide
    });

    const size = 3; 
    const offset = size / 2;

    const faceData = [
      { pos: [0, 0, offset], rot: [0, 0, 0], dir: [0, 0, 1] },       
      { pos: [0, 0, -offset], rot: [0, Math.PI, 0], dir: [0, 0, -1] }, 
      { pos: [0, offset, 0], rot: [-Math.PI/2, 0, 0], dir: [0, 1, 0] }, 
      { pos: [0, -offset, 0], rot: [Math.PI/2, 0, 0], dir: [0, -1, 0] }, 
      { pos: [-offset, 0, 0], rot: [0, -Math.PI/2, 0], dir: [-1, 0, 0] }, 
      { pos: [offset, 0, 0], rot: [0, Math.PI/2, 0], dir: [1, 0, 0] },    
    ];

    faceData.forEach((data) => {
      const face = new THREE.Mesh(new THREE.PlaneGeometry(size, size), brightMat);
      const startPos = new THREE.Vector3(...data.pos);
      face.position.copy(startPos);
      face.rotation.set(...data.rot);
      
      const moveDir = new THREE.Vector3(...data.dir);
      const endPos = startPos.clone().add(moveDir.multiplyScalar(7));

      face.userData = { origin: startPos, target: endPos };
      cubeGroupRef.current.add(face);
    });

    const createCanvasLabel = (text, fontSize, color, glow) => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      canvas.width = 1024; canvas.height = 256;
      ctx.fillStyle = color;
      ctx.font = `bold ${fontSize}px "Courier New", monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.shadowColor = glow;
      ctx.shadowBlur = 40;
      ctx.fillText(text, 512, 128);

      const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ 
        map: new THREE.CanvasTexture(canvas),
        transparent: true,
        opacity: 0 
      }));
      
      sprite.scale.set(8, 2, 1);
      return sprite;
    };

    const eidLabel = createCanvasLabel("Eid Mubarak!", 120, "#FF9100", "#FF5722");
    eidLabel.position.set(0, 1.2, 0); 
    cubeGroupRef.current.add(eidLabel);

    const bestWishesLabel = createCanvasLabel("Best Wishes", 100, "#FF9100", "#FF5722");
    bestWishesLabel.position.set(0, -1.8, 0); 
    cubeGroupRef.current.add(bestWishesLabel);

    camera.position.z = 15;

    const onMouseClick = (event) => {
      if (isOpenRef.current) return; 

      if (shootSound.buffer) {
        if (shootSound.isPlaying) shootSound.stop();
        shootSound.play();
      }

      const moonGeo = new THREE.SphereGeometry(0.4, 32, 32);
      const moonMat = new THREE.MeshBasicMaterial({ color: 0xffddaa });
      const moon = new THREE.Mesh(moonGeo, moonMat);

      const mouse = new THREE.Vector2();
      mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
      mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;

      const raycaster = new THREE.Raycaster();
      raycaster.setFromCamera(mouse, camera);

      moon.position.copy(camera.position);
      moon.position.y -= 1.5;
      moon.userData.velocity = raycaster.ray.direction.clone().multiplyScalar(0.8);
      moon.userData.lifespan = 0; 
      moon.userData.stuck = false;

      scene.add(moon);
      moonsRef.current.push(moon);
    };

    window.addEventListener('mousedown', onMouseClick);

    const onResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    };
    window.addEventListener('resize', onResize);

    const animate = () => {
      requestAnimationFrame(animate);
  
      let currentRotationSpeed = 0.01;
      
      if (isOpenRef.current) {
        currentRotationSpeed = 0.002;
      } else {
        currentRotationSpeed = 0.01 + ((100 - healthRef.current) * 0.0005); 
      }

      cubeGroupRef.current.rotation.y += currentRotationSpeed;
      cubeGroupRef.current.rotation.x += currentRotationSpeed;

      for (let i = moonsRef.current.length - 1; i >= 0; i--) {
        const moon = moonsRef.current[i];

        if (isOpenRef.current) {
          if (moon.parent) moon.parent.remove(moon);
          moon.geometry.dispose();
          moon.material.dispose();
          moonsRef.current.splice(i, 1);
          continue; 
        }

        if (!moon.userData.stuck) {
          moon.position.add(moon.userData.velocity);
          moon.userData.lifespan += 1; 

          if (moon.position.length() < 2.5) {
            moon.userData.stuck = true;
            cubeGroupRef.current.attach(moon);

            healthRef.current -= 20;
            if (healthRef.current < 0) healthRef.current = 0; 
            
            setUiHealth(healthRef.current); 

            if (healthRef.current === 0) {
              isOpenRef.current = true;
              
              if (victorySound.buffer) {
                if (victorySound.isPlaying) victorySound.stop();
                victorySound.play();
              }

              setTimeout(() => {
                healthRef.current = 100;
                setUiHealth(100);
                isOpenRef.current = false;
                
                if (victorySound.isPlaying) victorySound.stop();
              }, 5000);
            }
          } 
          else if (moon.position.length() > 40 || moon.userData.lifespan > 100) {
            if (moon.parent) moon.parent.remove(moon);
            moon.geometry.dispose();
            moon.material.dispose();
            moonsRef.current.splice(i, 1);
          }
        }
      }

      const cubeExplodeSpeed = isOpenRef.current ? 0.01 : 0.05; 
      const textFadeSpeed = isOpenRef.current ? 0.02 : 0.10; 

      cubeGroupRef.current.children.forEach((child) => {
        if (child.userData.target) {
          const destination = isOpenRef.current ? child.userData.target : child.userData.origin;
          child.position.lerp(destination, cubeExplodeSpeed);
        }
      });

      const targetOpacity = isOpenRef.current ? 1 : 0;
      eidLabel.material.opacity = THREE.MathUtils.lerp(eidLabel.material.opacity, targetOpacity, textFadeSpeed);
      bestWishesLabel.material.opacity = THREE.MathUtils.lerp(bestWishesLabel.material.opacity, targetOpacity, textFadeSpeed);

      renderer.render(scene, camera);
    };
    
    animate();

    return () => {
      window.removeEventListener('mousedown', onMouseClick);
      window.removeEventListener('resize', onResize);
      renderer.dispose();
    };
  }, []);

  return (
    <div style={{ position: 'relative', width: '100vw', height: '100vh', backgroundColor: '#120424' }}>
      <div style={{
        position: 'absolute', top: 30, left: '50%', transform: 'translateX(-50%)',
        width: '350px', textAlign: 'center', color: '#FF9100', fontFamily: '"Courier New", monospace', zIndex: 10,
        pointerEvents: 'none' 
      }}>
        <h2 style={{ margin: '0 0 10px 0', textShadow: '0 0 10px #FF5722' }}>
          CUBE INTEGRITY: {uiHealth}%
        </h2>
        <div style={{ width: '100%', height: '25px', backgroundColor: 'rgba(0,0,0,0.5)', border: '2px solid #FF9100', borderRadius: '5px', overflow: 'hidden' }}>
          <div style={{ 
            width: `${uiHealth}%`, height: '100%', 
            backgroundColor: uiHealth > 30 ? '#FF9100' : '#ff0000', 
            boxShadow: '0 0 10px #FF5722',
            transition: 'width 0.2s, background-color 0.2s' 
          }} />
        </div>
        <p style={{ marginTop: '10px', fontSize: '1.2rem', fontWeight: 'bold' }}>
          {uiHealth > 0 ? "CLICK TO SHOOT MOONS!" : "RESETTING SOON..."}
        </p>
      </div>
      <div ref={mountRef} style={{ width: '100%', height: '100%' }} />
    </div>
  );
};

export default Cube;