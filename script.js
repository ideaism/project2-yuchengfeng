// ====== 配置区域 ======
// Mapbox Access Token
mapboxgl.accessToken = 'pk.eyJ1IjoiYmVpaml4aW5mZWkiLCJhIjoiY21rMTdsa3BiMDM5NTNkcG5jMTFsd3h2cSJ9.XubFxj4ZWqfFe-3hXRnyXQ';

// ====== 初始化地图 ======
// 初始视角设为“上帝视角”（英国全境）
const map = new mapboxgl.Map({
    container: 'map',
    style: 'mapbox://styles/mapbox/dark-v11', // 深色底图
    center: [-1.3, 52.0], // 英国中心
    zoom: 5.5,
    pitch: 0
});

// 音效系统 (Web Audio API)
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();

function playSound(type) {
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const osc = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();
    
    osc.connect(gainNode);
    gainNode.connect(audioCtx.destination);
    
    if (type === 'hover') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(800, audioCtx.currentTime);
        gainNode.gain.setValueAtTime(0.05, audioCtx.currentTime);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.05);
    } else if (type === 'click') {
        osc.type = 'square';
        osc.frequency.setValueAtTime(200, audioCtx.currentTime);
        gainNode.gain.setValueAtTime(0.1, audioCtx.currentTime);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.05);
    } else if (type === 'alert') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(150, audioCtx.currentTime); // 稍微调高频率更刺耳
        osc.frequency.linearRampToValueAtTime(50, audioCtx.currentTime + 0.3);
        gainNode.gain.setValueAtTime(0.15, audioCtx.currentTime);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.3);
    }
}

// ====== 地图加载逻辑 ======
map.on('load', () => {
    
    // ============================================================
    // 1. 伦敦数据：圆形辐射分布 (Organic City Distribution)
    // ============================================================
    
    const londonFeatures = [];
    const pointsCount = 6000; // 点的数量
    const center = [-0.1276, 51.5074]; // 伦敦中心

    for (let i = 0; i < pointsCount; i++) {
        // 使用极坐标生成圆形分布，越靠近中心越密集
        const r = 0.25 * Math.sqrt(Math.random()); 
        const theta = Math.random() * 2 * Math.PI;

        // 经度修正 (x1.6) 以防止在高纬度变成椭圆
        const lng = center[0] + r * Math.cos(theta) * 1.6;
        const lat = center[1] + r * Math.sin(theta);
        
        londonFeatures.push({
            type: 'Feature',
            geometry: {
                type: 'Point',
                coordinates: [lng, lat]
            },
            properties: {
                id: "CAM-" + Math.floor(10000 + Math.random() * 90000),
                status: Math.random() > 0.9 ? "MAINTENANCE" : "ACTIVE",
                sector: "SEC-" + Math.floor(Math.random() * 50)
            }
        });
    }

    const londonSimulationData = {
        type: 'FeatureCollection',
        features: londonFeatures
    };

    // 添加数据源
    map.addSource('london-cctv', {
        type: 'geojson',
        data: londonSimulationData 
    });

    // 添加图层
    map.addLayer({
        id: 'london-points',
        type: 'circle',
        source: 'london-cctv',
        paint: {
            'circle-radius': {
                'base': 1.75,
                'stops': [[10, 2], [14, 5]]
            },
            'circle-color': '#ff3333', // 警告红
            'circle-opacity': 0.6,
            'circle-blur': 0.4
        }
    });

    // ============================================================
    // 2. 温彻斯特数据 (保持不变)
    // ============================================================
    fetch('winchester.json')
        .then(response => response.json())
        .then(data => {
            const features = data.map(item => ({
                type: 'Feature',
                geometry: {
                    type: 'Point',
                    coordinates: item.coordinates
                },
                properties: {
                    url: item.url,
                    timestamp: item.timestamp,
                    name: item.name
                }
            }));

            const winchesterGeoJSON = {
                type: 'FeatureCollection',
                features: features
            };

            map.addSource('winchester-cctv', {
                type: 'geojson',
                data: winchesterGeoJSON
            });

            map.addLayer({
                id: 'winchester-points',
                type: 'circle',
                source: 'winchester-cctv',
                paint: {
                    'circle-radius': 8, 
                    'circle-color': '#00ff41', // 黑客绿
                    'circle-stroke-width': 2,
                    'circle-stroke-color': '#ffffff'
                }
            });
            
            // 鼠标变成手型
            map.on('mouseenter', 'winchester-points', () => map.getCanvas().style.cursor = 'pointer');
            map.on('mouseleave', 'winchester-points', () => map.getCanvas().style.cursor = '');
        })
        .catch(err => console.error("Error loading Winchester data:", err));


    // ============================================================
    // 3. 交互逻辑 (关键修复部分)
    // ============================================================
    
    // --- 伦敦交互逻辑 ---
    
    // 必须确保图层ID 'london-points' 与上面 addLayer 的 id 一致
    map.on('click', 'london-points', (e) => {
        // 1. 播放警告音
        playSound('alert'); 
        
        // 2. 获取数据
        const coordinates = e.features[0].geometry.coordinates.slice();
        const props = e.features[0].properties;

        // 3. 构建弹窗内容 (模拟被拒绝)
        const htmlContent = `
            <div style="color: #ff3333; font-family: 'Courier New', monospace; min-width: 150px;">
                <h3 style="margin:0 0 5px 0; border-bottom: 1px solid #ff3333; font-size: 14px;">⚠️ WARNING</h3>
                <p style="margin: 2px 0; font-size: 12px;"><strong>ID:</strong> ${props.id}</p>
                <p style="margin: 2px 0; font-size: 12px;"><strong>SEC:</strong> ${props.sector}</p>
                <div style="margin-top: 8px; background: #330000; padding: 5px; text-align: center; border: 1px dashed red; font-weight: bold; font-size: 12px;">
                    ACCESS DENIED<br>ENCRYPTED SIGNAL
                </div>
            </div>
        `;

        // 4. 显示弹窗
        new mapboxgl.Popup({ closeButton: false, className: 'hacker-popup' })
            .setLngLat(coordinates)
            .setHTML(htmlContent)
            .addTo(map);
            
        updateCodeStream("ERROR: FIREWALL DETECTED.");
    });

    // 伦敦：鼠标悬停变为十字准星 (明确可点击)
    map.on('mouseenter', 'london-points', () => {
        playSound('hover');
        map.getCanvas().style.cursor = 'crosshair'; // 变成十字准星
        updateCodeStream("TARGET LOCKED...");
    });
    
    map.on('mouseleave', 'london-points', () => {
        map.getCanvas().style.cursor = '';
    });

    // --- 温彻斯特交互逻辑 ---
    map.on('click', 'winchester-points', (e) => {
        playSound('click');
        const coordinates = e.features[0].geometry.coordinates.slice();
        const props = e.features[0].properties;

        const htmlContent = `
            <img src="${props.url}" class="popup-img" alt="Evidence" style="width:100%; display:block;">
            <div class="popup-meta" style="margin-top:5px; font-size:10px; color:#aaa;">
                LOC: ${coordinates[1].toFixed(4)}, ${coordinates[0].toFixed(4)}<br>
                TIME: ${props.timestamp}
            </div>
        `;

        new mapboxgl.Popup({ closeButton: false })
            .setLngLat(coordinates)
            .setHTML(htmlContent)
            .addTo(map);
            
        updateCodeStream("DECODING SIGNAL... SUCCESS.");
    });
});

// ====== UI 控制逻辑 ======

const statusTarget = document.getElementById('status-target');
const statusDensity = document.getElementById('status-density');
const statusMode = document.getElementById('status-mode');
const codeStream = document.getElementById('code-stream');

function updateCodeStream(text) {
    // 只有当元素存在时才更新，防止报错
    if(codeStream) {
        codeStream.innerText = "> " + text + "\n" + codeStream.innerText;
    }
}

// 按钮：飞向伦敦
document.getElementById('btn-london').addEventListener('click', () => {
    playSound('click');
    map.flyTo({ center: [-0.1276, 51.5074], zoom: 12, pitch: 0, speed: 1.2 });
    
    // 更新面板
    statusTarget.innerText = "LONDON";
    statusTarget.style.color = "#ff3333";
    statusDensity.innerText = "CRITICAL (HIGH)";
    statusMode.innerText = "MASS SURVEILLANCE";
    updateCodeStream("INITIATING MASS SCAN...");
});

// 按钮：飞向温彻斯特
document.getElementById('btn-winchester').addEventListener('click', () => {
    playSound('click');
    map.flyTo({ center: [-1.31, 51.06], zoom: 15, pitch: 45, speed: 1.2 }); 
    
    // 更新面板
    statusTarget.innerText = "WINCHESTER";
    statusTarget.style.color = "#00ff41";
    statusDensity.innerText = "LOW / MANUAL";
    statusMode.innerText = "ETHNOGRAPHIC WALK";
    updateCodeStream("ACCESSING LOCAL ARCHIVE...");
});

// 模态框逻辑
const modal = document.getElementById('mission-modal');
const btnMission = document.getElementById('btn-mission');
const closeBtn = document.querySelector('.close-modal');

if (btnMission && modal) {
    btnMission.addEventListener('click', () => {
        playSound('click');
        modal.classList.remove('hidden');
    });
}

if (closeBtn && modal) {
    closeBtn.addEventListener('click', () => {
        playSound('click');
        modal.classList.add('hidden');
    });
}

// 时钟更新
setInterval(() => {
    const now = new Date();
    const clock = document.getElementById('clock');
    if(clock) clock.innerText = now.toLocaleTimeString();
}, 1000);