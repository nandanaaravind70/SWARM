// ===== Canvas Setup =====
const canvas = document.getElementById('simCanvas');
const ctx = canvas.getContext('2d');

// ===== Simulation State =====
let robots = [
    { id: 'R-1', x: 200, y: 150, vx: 2, vy: 1.5, targetX: 700, targetY: 350, battery: 92, status: 'active' },
    { id: 'R-2', x: 350, y: 250, vx: -1.5, vy: 2, targetX: 700, targetY: 350, battery: 87, status: 'active' },
    { id: 'R-3', x: 500, y: 180, vx: 1, vy: -2, targetX: 700, targetY: 350, battery: 78, status: 'active' }
];

let obstacles = [
    { x: 250, y: 180, radius: 25 },
    { x: 550, y: 320, radius: 30 }
];

let simulationTime = 0;
let collisionsAvoided = 0;
let selectedRobot = null;
let simulationRunning = true;
let zoom = 1;
let panX = 0, panY = 0;
let isDragging = false;
let lastMouseX, lastMouseY;

// ===== DOM Elements =====
const activeRobotsEl = document.getElementById('activeRobots');
const obstacleCountEl = document.getElementById('obstacleCount');
const collisionsAvoidedEl = document.getElementById('collisionsAvoided');
const simTimeEl = document.getElementById('simTime');
const robotListEl = document.getElementById('robotList');
const selectedRobotEl = document.getElementById('selectedRobot');
const logEntriesEl = document.getElementById('logEntries');
const mouseCoordsEl = document.getElementById('mouseCoords');
const speedControl = document.getElementById('speedControl');
const behaviorMode = document.getElementById('behaviorMode');

// ===== Initialize =====
function init() {
    updateStats();
    renderRobotList();
    addLogEntry('System initialized', 'info');
    addLogEntry('Robot R-1 deployed', 'success');
    addLogEntry('Robot R-2 deployed', 'success');
    addLogEntry('Robot R-3 deployed', 'success');
    
    // Start simulation
    requestAnimationFrame(updateSimulation);
}

// ===== Simulation Update =====
function updateSimulation() {
    if (!simulationRunning) return;
    
    // Update robot positions based on behavior
    robots.forEach(robot => {
        const speed = speedControl ? parseInt(speedControl.value) : 5;
        const behavior = behaviorMode ? behaviorMode.value : 'avoid';
        
        switch(behavior) {
            case 'avoid':
                updateObstacleAvoidance(robot, speed);
                break;
            case 'flock':
                updateFlocking(robot, speed);
                break;
            case 'search':
                updateSearchPattern(robot, speed);
                break;
        }
        
        // Check boundaries
        if (robot.x < 20 || robot.x > canvas.width - 20) robot.vx *= -1;
        if (robot.y < 20 || robot.y > canvas.height - 20) robot.vy *= -1;
    });
    
    // Check collisions with obstacles
    checkCollisions();
    
    // Update simulation time
    simulationTime += 0.1;
    simTimeEl.textContent = simulationTime.toFixed(1) + 's';
    
    // Draw everything
    drawCanvas();
    
    // Continue loop
    requestAnimationFrame(updateSimulation);
}

// ===== Behavior Algorithms =====
function updateObstacleAvoidance(robot, speed) {
    // Move towards target
    const dx = robot.targetX - robot.x;
    const dy = robot.targetY - robot.y;
    const distance = Math.sqrt(dx * dx + dy * dy);
    
    if (distance > 10) {
        robot.vx = (dx / distance) * speed * 0.5;
        robot.vy = (dy / distance) * speed * 0.5;
    }
    
    // Avoid obstacles
    obstacles.forEach(obstacle => {
        const obsDx = robot.x - obstacle.x;
        const obsDy = robot.y - obstacle.y;
        const obsDist = Math.sqrt(obsDx * obsDx + obsDy * obsDy);
        
        if (obsDist < 50) {
            const avoidX = obsDx / obsDist * speed * 2;
            const avoidY = obsDy / obsDist * speed * 2;
            robot.vx += avoidX;
            robot.vy += avoidY;
        }
    });
    
    robot.x += robot.vx;
    robot.y += robot.vy;
}

function updateFlocking(robot, speed) {
    // Simple flocking behavior
    let centerX = 0, centerY = 0;
    robots.forEach(r => {
        centerX += r.x;
        centerY += r.y;
    });
    centerX /= robots.length;
    centerY /= robots.length;
    
    robot.vx += (centerX - robot.x) * 0.01;
    robot.vy += (centerY - robot.y) * 0.01;
    
    // Limit speed
    const maxSpeed = speed;
    const currentSpeed = Math.sqrt(robot.vx * robot.vx + robot.vy * robot.vy);
    if (currentSpeed > maxSpeed) {
        robot.vx = (robot.vx / currentSpeed) * maxSpeed;
        robot.vy = (robot.vy / currentSpeed) * maxSpeed;
    }
    
    robot.x += robot.vx;
    robot.y += robot.vy;
}

function updateSearchPattern(robot, speed) {
    // Spiral search pattern
    const time = simulationTime;
    robot.x += Math.sin(time + robot.id.charCodeAt(2)) * speed;
    robot.y += Math.cos(time + robot.id.charCodeAt(2)) * speed;
}

// ===== Collision Detection =====
function checkCollisions() {
    robots.forEach(robot => {
        obstacles.forEach(obstacle => {
            const dx = robot.x - obstacle.x;
            const dy = robot.y - obstacle.y;
            const distance = Math.sqrt(dx * dx + dy * dy);
            
            if (distance < 30) {
                // Collision avoided - bounce back
                robot.x = robot.x - robot.vx * 2;
                robot.y = robot.y - robot.vy * 2;
                robot.vx *= -0.5;
                robot.vy *= -0.5;
                collisionsAvoided++;
                collisionsAvoidedEl.textContent = collisionsAvoided;
                
                addLogEntry(`Robot ${robot.id} avoided obstacle`, 'warning');
            }
        });
    });
}

// ===== Drawing =====
function drawCanvas() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // Apply zoom and pan
    ctx.save();
    ctx.translate(panX, panY);
    ctx.scale(zoom, zoom);
    
    // Draw grid
    ctx.strokeStyle = '#2A3A4A';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 0; i < canvas.width; i += 50) {
        ctx.moveTo(i, 0);
        ctx.lineTo(i, canvas.height);
    }
    for (let i = 0; i < canvas.height; i += 50) {
        ctx.moveTo(0, i);
        ctx.lineTo(canvas.width, i);
    }
    ctx.stroke();
    
    // Draw target area
    ctx.fillStyle = 'rgba(76, 175, 80, 0.1)';
    ctx.strokeStyle = '#4CAF50';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(700, 350, 40, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    
    // Draw obstacles
    obstacles.forEach(obstacle => {
        ctx.fillStyle = 'rgba(255, 107, 53, 0.3)';
        ctx.strokeStyle = '#FF6B35';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(obstacle.x, obstacle.y, obstacle.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        
        // Hazard pattern
        ctx.strokeStyle = '#FF6B35';
        ctx.lineWidth = 1;
        for (let i = 0; i < 4; i++) {
            const angle = (i * Math.PI / 2) + (Date.now() * 0.001);
            ctx.beginPath();
            ctx.moveTo(obstacle.x + Math.cos(angle) * 20, obstacle.y + Math.sin(angle) * 20);
            ctx.lineTo(obstacle.x + Math.cos(angle) * 35, obstacle.y + Math.sin(angle) * 35);
            ctx.stroke();
        }
    });
    
    // Draw robots
    robots.forEach((robot, index) => {
        // Draw connection lines
        ctx.strokeStyle = 'rgba(0, 188, 212, 0.2)';
        ctx.lineWidth = 1;
        robots.forEach(other => {
            if (robot.id !== other.id) {
                ctx.beginPath();
                ctx.moveTo(robot.x, robot.y);
                ctx.lineTo(other.x, other.y);
                ctx.stroke();
            }
        });
        
        // Robot body
        ctx.fillStyle = robot.id === selectedRobot ? '#FF6B35' : '#00BCD4';
        ctx.shadowColor = robot.id === selectedRobot ? '#FF6B35' : '#00BCD4';
        ctx.shadowBlur = 15;
        ctx.beginPath();
        ctx.arc(robot.x, robot.y, 15, 0, Math.PI * 2);
        ctx.fill();
        
        // Robot ID
        ctx.shadowBlur = 0;
        ctx.fillStyle = 'white';
        ctx.font = 'bold 12px Inter';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(robot.id, robot.x, robot.y);
        
        // Sensor range
        ctx.strokeStyle = 'rgba(0, 188, 212, 0.2)';
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.arc(robot.x, robot.y, 30, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
    });
    
    ctx.restore();
}

// ===== Render Robot List =====
function renderRobotList() {
    robotListEl.innerHTML = '';
    
    robots.forEach(robot => {
        const robotItem = document.createElement('div');
        robotItem.className = `robot-item ${robot.id === selectedRobot ? 'selected' : ''}`;
        robotItem.onclick = () => selectRobot(robot.id);
        
        const batteryPercent = Math.floor(robot.battery);
        
        robotItem.innerHTML = `
            <div class="robot-avatar">${robot.id}</div>
            <div class="robot-info">
                <div class="robot-name">Robot ${robot.id}</div>
                <div class="robot-status active">
                    <i class="fas fa-circle"></i> ${robot.status}
                </div>
            </div>
            <div class="robot-battery">
                <div class="battery-level" style="width: ${batteryPercent}%"></div>
            </div>
        `;
        
        robotListEl.appendChild(robotItem);
    });
    
    document.getElementById('robotCount').textContent = robots.length;
}

// ===== Select Robot =====
function selectRobot(robotId) {
    selectedRobot = robotId;
    renderRobotList();
    
    const robot = robots.find(r => r.id === robotId);
    if (robot) {
        selectedRobotEl.innerHTML = `
            <div class="robot-detail">
                <div class="robot-detail-header">
                    <div class="robot-detail-avatar">${robot.id}</div>
                    <div class="robot-detail-info">
                        <h4>Robot ${robot.id}</h4>
                        <span class="robot-status active">
                            <i class="fas fa-circle"></i> ${robot.status}
                        </span>
                    </div>
                </div>
                <div class="robot-detail-grid">
                    <div class="detail-item">
                        <span class="detail-label">Position X</span>
                        <span class="detail-value">${Math.round(robot.x)}</span>
                    </div>
                    <div class="detail-item">
                        <span class="detail-label">Position Y</span>
                        <span class="detail-value">${Math.round(robot.y)}</span>
                    </div>
                    <div class="detail-item">
                        <span class="detail-label">Speed</span>
                        <span class="detail-value">${Math.sqrt(robot.vx * robot.vx + robot.vy * robot.vy).toFixed(1)} px/s</span>
                    </div>
                    <div class="detail-item">
                        <span class="detail-label">Battery</span>
                        <span class="detail-value">${robot.battery}%</span>
                    </div>
                </div>
            </div>
        `;
    }
}

// ===== Add Robot =====
document.getElementById('addRobotBtn').addEventListener('click', () => {
    const newId = `R-${robots.length + 1}`;
    const newRobot = {
        id: newId,
        x: Math.random() * 700 + 50,
        y: Math.random() * 400 + 50,
        vx: Math.random() * 4 - 2,
        vy: Math.random() * 4 - 2,
        targetX: 700,
        targetY: 350,
        battery: 100,
        status: 'active'
    };
    
    robots.push(newRobot);
    renderRobotList();
    updateStats();
    addLogEntry(`Robot ${newId} deployed`, 'success');
});

// ===== Reset Simulation =====
document.getElementById('resetSimBtn').addEventListener('click', () => {
    robots = [
        { id: 'R-1', x: 200, y: 150, vx: 2, vy: 1.5, targetX: 700, targetY: 350, battery: 92, status: 'active' },
        { id: 'R-2', x: 350, y: 250, vx: -1.5, vy: 2, targetX: 700, targetY: 350, battery: 87, status: 'active' },
        { id: 'R-3', x: 500, y: 180, vx: 1, vy: -2, targetX: 700, targetY: 350, battery: 78, status: 'active' }
    ];
    
    obstacles = [
        { x: 250, y: 180, radius: 25 },
        { x: 550, y: 320, radius: 30 }
    ];
    
    simulationTime = 0;
    collisionsAvoided = 0;
    selectedRobot = null;
    
    renderRobotList();
    updateStats();
    selectedRobotEl.innerHTML = '<div class="no-selection">Click on a robot to view details</div>';
    logEntriesEl.innerHTML = '';
    addLogEntry('System reset', 'info');
    addLogEntry('Robots redeployed', 'success');
});

// ===== Update Stats =====
function updateStats() {
    activeRobotsEl.textContent = robots.length;
    obstacleCountEl.textContent = obstacles.length;
    collisionsAvoidedEl.textContent = collisionsAvoided;
    document.getElementById('obstacleCountList').textContent = obstacles.length;
    
    // Update live metrics
    const avgSpeed = robots.reduce((sum, r) => sum + Math.sqrt(r.vx * r.vx + r.vy * r.vy), 0) / robots.length;
    document.getElementById('avgSpeed').textContent = avgSpeed.toFixed(1) + ' px/s';
    
    const avgBattery = robots.reduce((sum, r) => sum + r.battery, 0) / robots.length;
    document.getElementById('avgBattery').textContent = Math.round(avgBattery) + '%';
    
    // Calculate coverage (simplified)
    const coverage = Math.min(100, (simulationTime * 5)).toFixed(0);
    document.getElementById('coverage').textContent = coverage + '%';
}

// ===== Add Log Entry =====
function addLogEntry(message, type = 'info') {
    const entry = document.createElement('div');
    entry.className = `log-entry ${type}`;
    
    const time = new Date().toLocaleTimeString('en-US', { 
        hour12: false, 
        minute: '2-digit', 
        second: '2-digit' 
    });
    
    entry.innerHTML = `
        <span class="log-time">${time}</span>
        <span class="log-text">${message}</span>
    `;
    
    logEntriesEl.appendChild(entry);
    logEntriesEl.scrollTop = logEntriesEl.scrollHeight;
}

// ===== Clear Log =====
document.getElementById('clearLog').addEventListener('click', () => {
    logEntriesEl.innerHTML = '';
    addLogEntry('Log cleared', 'info');
});

// ===== Canvas Interactions =====
canvas.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    
    const mouseX = (e.clientX - rect.left) * scaleX;
    const mouseY = (e.clientY - rect.top) * scaleY;
    
    mouseCoordsEl.textContent = `X: ${Math.round(mouseX)}, Y: ${Math.round(mouseY)}`;
});

canvas.addEventListener('click', (e) => {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    
    const clickX = (e.clientX - rect.left) * scaleX;
    const clickY = (e.clientY - rect.top) * scaleY;
    
    // Check if clicked on a robot
    let clickedRobot = null;
    robots.forEach(robot => {
        const dist = Math.sqrt((clickX - robot.x) ** 2 + (clickY - robot.y) ** 2);
        if (dist < 20) {
            clickedRobot = robot.id;
        }
    });
    
    if (clickedRobot) {
        selectRobot(clickedRobot);
    } else {
        // Add new obstacle on shift+click
        if (e.shiftKey) {
            obstacles.push({ x: clickX, y: clickY, radius: 25 });
            updateStats();
            addLogEntry(`Obstacle added at (${Math.round(clickX)}, ${Math.round(clickY)})`, 'info');
        }
    }
});

// ===== Zoom Controls =====
document.getElementById('zoomIn').addEventListener('click', () => {
    zoom = Math.min(zoom + 0.2, 3);
});

document.getElementById('zoomOut').addEventListener('click', () => {
    zoom = Math.max(zoom - 0.2, 0.5);
});

document.getElementById('fitView').addEventListener('click', () => {
    zoom = 1;
    panX = 0;
    panY = 0;
});

// ===== Pan Controls =====
canvas.addEventListener('mousedown', (e) => {
    if (e.altKey) {
        isDragging = true;
        lastMouseX = e.clientX;
        lastMouseY = e.clientY;
        canvas.style.cursor = 'grabbing';
    }
});

canvas.addEventListener('mousemove', (e) => {
    if (isDragging) {
        const dx = e.clientX - lastMouseX;
        const dy = e.clientY - lastMouseY;
        panX += dx;
        panY += dy;
        lastMouseX = e.clientX;
        lastMouseY = e.clientY;
    }
});

canvas.addEventListener('mouseup', () => {
    isDragging = false;
    canvas.style.cursor = 'crosshair';
});

canvas.addEventListener('mouseleave', () => {
    isDragging = false;
    canvas.style.cursor = 'crosshair';
});

// ===== Initialize =====
init();

// ===== Keyboard Shortcuts =====
document.addEventListener('keydown', (e) => {
    switch(e.key) {
        case ' ':
            simulationRunning = !simulationRunning;
            addLogEntry(simulationRunning ? 'Simulation resumed' : 'Simulation paused', 'info');
            if (simulationRunning) requestAnimationFrame(updateSimulation);
            break;
        case 'Delete':
            if (e.shiftKey && selectedRobot) {
                robots = robots.filter(r => r.id !== selectedRobot);
                selectedRobot = null;
                renderRobotList();
                selectedRobotEl.innerHTML = '<div class="no-selection">Click on a robot to view details</div>';
                updateStats();
                addLogEntry('Robot removed', 'warning');
            }
            break;
    }
});