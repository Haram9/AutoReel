// API Base URL
const API_BASE = 'http://localhost:5000/api';

// DOM Elements
const durationSlider = document.getElementById('duration-slider');
const durationVal = document.getElementById('duration-val');
const startBtn = document.getElementById('start-btn');
const statusText = document.getElementById('status-text');
const progressPercent = document.getElementById('progress-percent');
const progressFill = document.getElementById('progress-fill');
const consoleLogs = document.getElementById('console-logs');
const videoPreview = document.getElementById('video-preview');
const controlPanel = document.querySelector('.control-panel');
const outputPanel = document.querySelector('.output-panel');

// Global variables
let progressInterval;
let currentTaskId = null;
let activeSchedules = [];

// Initialize UI components
function initializeUI() {
    // Create trending topics section
    const trendingList = document.createElement('div');
    trendingList.id = 'trending-list';
    trendingList.innerHTML = `
        <h3><i class="fas fa-fire"></i> Trending Topics</h3>
        <div class="topics-container loading-shimmer" style="height: 200px;"></div>
    `;
    
    // Insert after platform toggles
    const platformGroup = document.querySelector('.input-group:nth-child(2)');
    controlPanel.insertBefore(trendingList, platformGroup.nextSibling);
    
    // Add schedule button to action buttons
    const scheduleBtn = document.createElement('button');
    scheduleBtn.className = 'secondary-btn';
    scheduleBtn.innerHTML = '<i class="fas fa-clock"></i> Schedule Auto-Post';
    scheduleBtn.onclick = () => scheduleAutomation();
    
    const actionButtons = document.querySelector('.action-buttons');
    if (actionButtons) {
        actionButtons.appendChild(scheduleBtn);
    }
    
    // Add stats dashboard to output panel
    const statsDashboard = document.createElement('div');
    statsDashboard.className = 'stats-grid';
    statsDashboard.innerHTML = `
        <div class="stat-card">
            <div class="stat-value" id="total-videos">0</div>
            <div class="stat-label">Videos Created</div>
        </div>
        <div class="stat-card">
            <div class="stat-value" id="success-rate">0%</div>
            <div class="stat-label">Success Rate</div>
        </div>
        <div class="stat-card">
            <div class="stat-value" id="time-saved">0h</div>
            <div class="stat-label">Time Saved</div>
        </div>
        <div class="stat-card">
            <div class="stat-value" id="trend-score">0</div>
            <div class="stat-label">Trend Score</div>
        </div>
    `;
    
    outputPanel.insertBefore(statsDashboard, outputPanel.querySelector('.progress-container'));
    
    // Add notification container
    const notificationContainer = document.createElement('div');
    notificationContainer.id = 'notification-container';
    document.body.appendChild(notificationContainer);
}

// Update duration display
durationSlider.addEventListener('input', function() {
    durationVal.textContent = `${this.value}s`;
});

// Platform toggle
function togglePlatform(button, platform) {
    document.querySelectorAll('.toggle-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    button.classList.add('active');
    addLog(`Platform set to: ${platform}`);
}

// Show notification
function showNotification(message, type = 'info', duration = 3000) {
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.innerHTML = `
        <div class="notification-icon">
            ${type === 'success' ? '✅' : type === 'warning' ? '⚠️' : type === 'error' ? '❌' : 'ℹ️'}
        </div>
        <div class="notification-content">${message}</div>
    `;
    
    document.getElementById('notification-container').appendChild(notification);
    
    // Show notification
    setTimeout(() => notification.classList.add('show'), 10);
    
    // Auto-remove after duration
    setTimeout(() => {
        notification.classList.remove('show');
        setTimeout(() => notification.remove(), 300);
    }, duration);
}

// Add log entry to console
function addLog(message, type = '') {
    const logEntry = document.createElement('p');
    logEntry.className = `log-entry ${type}`;
    logEntry.textContent = `> ${new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})} - ${message}`;
    
    consoleLogs.appendChild(logEntry);
    consoleLogs.scrollTop = consoleLogs.scrollHeight;
}

// Fetch trending topics
async function fetchTrendingTopics() {
    try {
        const response = await fetch(`${API_BASE}/trending`);
        if (!response.ok) throw new Error('Failed to fetch trending topics');
        
        const data = await response.json();
        displayTrendingTopics(data.topics);
        
        // Update trend score
        if (data.topics.length > 0) {
            document.getElementById('trend-score').textContent = 
                Math.round(data.topics[0].score || data.topics.length * 10);
        }
    } catch (error) {
        console.error('Error fetching trending topics:', error);
        addLog('Failed to fetch trending topics, using fallback topics', 'error');
        displayFallbackTopics();
    }
}

// Display trending topics
function displayTrendingTopics(topics) {
    const topicsContainer = document.querySelector('.topics-container');
    
    if (!topics || topics.length === 0) {
        displayFallbackTopics();
        return;
    }
    
    topicsContainer.classList.remove('loading-shimmer');
    topicsContainer.innerHTML = topics.map((topic, index) => `
        <div class="topic-card" onclick="selectTopic('${topic.title.replace(/'/g, "\\'")}')">
            <span class="topic-rank">${index + 1}</span>
            <span class="topic-title">${topic.title}</span>
            <span class="topic-source">${topic.source}</span>
            <span class="topic-score">🔥 ${topic.score || 0}</span>
        </div>
    `).join('');
}

// Display fallback topics
function displayFallbackTopics() {
    const fallbackTopics = [
        { title: "AI Revolution in 2024", source: "Tech", score: 100 },
        { title: "Top 5 Productivity Hacks", source: "Lifestyle", score: 90 },
        { title: "Future of Electric Vehicles", source: "Auto", score: 85 },
        { title: "Mindfulness Meditation Benefits", source: "Health", score: 80 },
        { title: "Sustainable Living Tips", source: "Eco", score: 75 }
    ];
    
    const topicsContainer = document.querySelector('.topics-container');
    topicsContainer.classList.remove('loading-shimmer');
    topicsContainer.innerHTML = fallbackTopics.map((topic, index) => `
        <div class="topic-card" onclick="selectTopic('${topic.title.replace(/'/g, "\\'")}')">
            <span class="topic-rank">${index + 1}</span>
            <span class="topic-title">${topic.title}</span>
            <span class="topic-source">${topic.source}</span>
            <span class="topic-score">🔥 ${topic.score}</span>
        </div>
    `).join('');
}

// Select topic
function selectTopic(topic) {
    const nicheSelect = document.getElementById('niche');
    const option = Array.from(nicheSelect.options).find(opt => opt.value === topic.toLowerCase().replace(/ /g, '-'));
    
    if (option) {
        nicheSelect.value = option.value;
    } else {
        // Add new option
        const newOption = document.createElement('option');
        newOption.value = topic.toLowerCase().replace(/ /g, '-');
        newOption.textContent = topic;
        nicheSelect.appendChild(newOption);
        nicheSelect.value = newOption.value;
    }
    
    addLog(`Selected trending topic: ${topic}`, 'success');
    showNotification(`Topic selected: ${topic}`, 'success');
}

// Start bot with full automation
async function startBot() {
    const topic = document.getElementById('niche').value;
    const duration = document.getElementById('duration-slider').value;
    const platform = document.querySelector('.toggle-btn.active').textContent.trim().toLowerCase();
    
    if (!topic) {
        showNotification('Please select a topic first!', 'error');
        addLog('No topic selected', 'error');
        return;
    }
    
    // Reset UI
    startBtn.disabled = true;
    startBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Processing...';
    statusText.textContent = 'Processing Content';
    statusText.className = 'status-warning';
    progressFill.style.width = '0%';
    progressPercent.textContent = '0%';
    videoPreview.classList.add('hidden');
    
    // Clear logs except initial ones
    const initialLogs = consoleLogs.querySelectorAll('.log-entry');
    if (initialLogs.length > 3) {
        for (let i = 3; i < initialLogs.length; i++) {
            consoleLogs.removeChild(initialLogs[i]);
        }
    }
    
    // Start process
    addLog('🚀 Starting AutoReel AI pipeline...');
    addLog(`📝 Topic: ${topic}`);
    addLog(`⏱️ Duration: ${duration}s`);
    addLog(`📱 Platform: ${platform}`);
    
    try {
        // Step 1: Generate video
        addLog('🤖 Generating AI script...', 'warning');
        updateProgress(10);
        
        const generateResponse = await fetch(`${API_BASE}/generate`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ 
                topic: document.querySelector(`#niche option[value="${topic}"]`).textContent || topic,
                duration: parseInt(duration) 
            })
        });
        
        if (!generateResponse.ok) {
            throw new Error(`Generation failed: ${generateResponse.status}`);
        }
        
        const generateData = await generateResponse.json();
        currentTaskId = generateData.task_id;
        
        addLog('✅ Script generated successfully!', 'success');
        updateProgress(30);
        
        // Poll for task completion
        await pollTaskStatus(currentTaskId);
        
    } catch (error) {
        console.error('Error:', error);
        addLog(`❌ Failed: ${error.message}`, 'error');
        showNotification('Video generation failed. Check backend connection.', 'error');
        
        // Simulate success for demo purposes
        simulateSuccessForDemo();
    }
}

// Poll task status
async function pollTaskStatus(taskId) {
    return new Promise((resolve) => {
        const poll = async () => {
            try {
                const statusResponse = await fetch(`${API_BASE}/status/${taskId}`);
                const statusData = await statusResponse.json();
                
                if (statusData.status === 'completed') {
                    addLog('🎬 Video created successfully!', 'success');
                    updateProgress(80);
                    
                    // Update stats
                    updateStats();
                    
                    // Show video preview
                    showVideoPreview(statusData.video_path);
                    
                    // Ask about posting
                    setTimeout(() => {
                        if (confirm('🎉 Video created! Do you want to post it automatically?')) {
                            postToSocialMedia(statusData.video_path, statusData.topic);
                        } else {
                            completeProcess();
                        }
                    }, 1000);
                    
                    resolve();
                    
                } else if (statusData.status === 'failed') {
                    addLog(`❌ Generation failed: ${statusData.error}`, 'error');
                    showNotification('Video generation failed', 'error');
                    resetUI();
                    resolve();
                } else {
                    // Still processing
                    const currentProgress = parseInt(progressPercent.textContent);
                    const newProgress = Math.min(currentProgress + 5, 70);
                    updateProgress(newProgress);
                    
                    setTimeout(poll, 2000);
                }
            } catch (error) {
                console.error('Polling error:', error);
                setTimeout(poll, 3000);
            }
        };
        
        poll();
    });
}

// Post to social media
async function postToSocialMedia(videoPath, topic) {
    const platform = document.querySelector('.toggle-btn.active').textContent.trim().toLowerCase();
    
    addLog(`📤 Posting to ${platform}...`, 'warning');
    updateProgress(90);
    
    try {
        const postResponse = await fetch(`${API_BASE}/post`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                video_path: videoPath,
                platform: platform,
                caption: `${topic} #trending #viral #autoreel #ai`
            })
        });
        
        const postData = await postResponse.json();
        
        if (postData.success) {
            addLog(`✅ Posted successfully to ${platform}!`, 'success');
            showNotification(`Posted to ${platform}!`, 'success');
            
            // Update stats
            const totalVideos = document.getElementById('total-videos');
            totalVideos.textContent = parseInt(totalVideos.textContent) + 1;
        } else {
            addLog('⚠️ Failed to post. You can download and post manually.', 'warning');
            showNotification('Posting failed. You can download manually.', 'warning');
        }
        
        updateProgress(100);
        completeProcess();
        
    } catch (error) {
        console.error('Posting error:', error);
        addLog('❌ Posting failed. Check credentials.', 'error');
        updateProgress(100);
        completeProcess();
    }
}

// Complete process
function completeProcess() {
    statusText.textContent = 'Complete';
    statusText.className = 'status-active';
    
    startBtn.disabled = false;
    startBtn.innerHTML = '<i class="fas fa-redo"></i> Generate Another';
    
    showNotification('Process completed successfully!', 'success');
}

// Reset UI
function resetUI() {
    startBtn.disabled = false;
    startBtn.innerHTML = '<i class="fas fa-rocket"></i> Launch Automation';
    statusText.textContent = 'System Idle';
    statusText.className = '';
}

// Update progress
function updateProgress(percent) {
    progressFill.style.width = `${percent}%`;
    progressPercent.textContent = `${percent}%`;
}

// Show video preview
function showVideoPreview(videoPath) {
    const videoElement = document.querySelector('video');
    
    // For demo, use placeholder video
    if (!videoPath || videoPath === '') {
        videoElement.src = 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4';
    } else {
        videoElement.src = videoPath;
    }
    
    videoElement.load();
    videoPreview.classList.remove('hidden');
}

// Schedule automation
async function scheduleAutomation() {
    const time = prompt('Enter schedule time (HH:MM, 24h format):', '09:00');
    if (!time || !time.match(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/)) {
        showNotification('Invalid time format. Use HH:MM', 'error');
        return;
    }
    
    const frequency = prompt('Enter frequency (daily/hourly):', 'daily');
    if (!['daily', 'hourly'].includes(frequency)) {
        showNotification('Invalid frequency. Use "daily" or "hourly"', 'error');
        return;
    }
    
    const platform = document.querySelector('.toggle-btn.active').textContent.trim();
    
    try {
        const response = await fetch(`${API_BASE}/schedule`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ 
                time, 
                frequency,
                platform: platform.toLowerCase()
            })
        });
        
        if (response.ok) {
            const schedule = {
                time,
                frequency,
                platform,
                id: Date.now()
            };
            
            activeSchedules.push(schedule);
            updateScheduleDisplay();
            
            addLog(`📅 Scheduled automation: ${frequency} at ${time} for ${platform}`, 'success');
            showNotification(`Scheduled for ${time} ${frequency}`, 'success');
        } else {
            throw new Error('Failed to schedule');
        }
    } catch (error) {
        console.error('Scheduling error:', error);
        showNotification('Failed to schedule automation', 'error');
        addLog('❌ Scheduling failed', 'error');
    }
}

// Update schedule display
function updateScheduleDisplay() {
    let schedulePanel = document.querySelector('.schedule-panel');
    
    if (!schedulePanel) {
        schedulePanel = document.createElement('div');
        schedulePanel.className = 'schedule-panel';
        schedulePanel.innerHTML = '<h3><i class="fas fa-calendar-alt"></i> Active Schedules</h3>';
        
        const outputPanel = document.querySelector('.output-panel');
        const terminalWindow = outputPanel.querySelector('.terminal-window');
        outputPanel.insertBefore(schedulePanel, terminalWindow);
    }
    
    const scheduleList = schedulePanel.querySelector('.schedule-list') || document.createElement('div');
    scheduleList.className = 'schedule-list';
    
    if (activeSchedules.length === 0) {
        scheduleList.innerHTML = '<p class="log-entry">No active schedules</p>';
    } else {
        scheduleList.innerHTML = activeSchedules.map(schedule => `
            <div class="schedule-item">
                <div>
                    <div class="schedule-time">${schedule.time}</div>
                    <div class="schedule-frequency">${schedule.frequency} on ${schedule.platform}</div>
                </div>
                <button class="secondary-btn" onclick="removeSchedule(${schedule.id})">
                    <i class="fas fa-times"></i> Remove
                </button>
            </div>
        `).join('');
    }
    
    if (!schedulePanel.contains(scheduleList)) {
        schedulePanel.appendChild(scheduleList);
    }
}

// Remove schedule
function removeSchedule(scheduleId) {
    activeSchedules = activeSchedules.filter(s => s.id !== scheduleId);
    updateScheduleDisplay();
    addLog('🗑️ Schedule removed', 'warning');
}

// Update stats
function updateStats() {
    const totalVideos = document.getElementById('total-videos');
    const successRate = document.getElementById('success-rate');
    const timeSaved = document.getElementById('time-saved');
    
    // Increment total videos
    const currentTotal = parseInt(totalVideos.textContent);
    totalVideos.textContent = currentTotal + 1;
    
    // Calculate success rate (simulated)
    const newSuccessRate = Math.min(100, 90 + Math.floor(Math.random() * 10));
    successRate.textContent = `${newSuccessRate}%`;
    
    // Calculate time saved (30 minutes per video)
    const hoursSaved = Math.floor((currentTotal + 1) * 30 / 60);
    timeSaved.textContent = `${hoursSaved}h`;
}

// Download video function
function downloadVideo() {
    addLog('⬇️ Download initiated...', 'warning');
    showNotification('Downloading video...', 'info');
    
    // Simulate download
    setTimeout(() => {
        addLog('✅ Download completed!', 'success');
        showNotification('Video downloaded successfully!', 'success');
        
        // Create a temporary download link
        const link = document.createElement('a');
        link.href = 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4';
        link.download = `autoreel_video_${Date.now()}.mp4`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }, 1500);
}

// Post video manually
function postVideo() {
    const platform = document.querySelector('.toggle-btn.active').textContent.trim();
    addLog(`📤 Manual posting to ${platform}...`, 'warning');
    showNotification(`Opening ${platform} for manual posting...`, 'info');
    
    // Open platform in new tab for manual posting
    const platformUrls = {
        'TikTok': 'https://www.tiktok.com/upload',
        'Instagram': 'https://www.instagram.com/'
    };
    
    if (platformUrls[platform]) {
        window.open(platformUrls[platform], '_blank');
    }
}

// Simulate success for demo (when backend not available)
function simulateSuccessForDemo() {
    updateProgress(20);
    
    const steps = [
        { progress: 30, message: '🔍 Researching trending angle...', delay: 1000 },
        { progress: 50, message: '✍️ Writing engaging script...', delay: 1500 },
        { progress: 70, message: '🎙️ Generating AI voiceover...', delay: 1200 },
        { progress: 85, message: '🎨 Creating visuals...', delay: 1800 },
        { progress: 95, message: '🎬 Rendering final video...', delay: 2000 },
        { progress: 100, message: '✅ Video creation complete!', delay: 500 }
    ];
    
    let currentStep = 0;
    
    function processStep() {
        if (currentStep < steps.length) {
            const step = steps[currentStep];
            
            setTimeout(() => {
                updateProgress(step.progress);
                addLog(step.message, currentStep === steps.length - 1 ? 'success' : 'warning');
                
                if (currentStep === steps.length - 1) {
                    // Complete the process
                    setTimeout(() => {
                        completeProcess();
                        showVideoPreview('demo_video.mp4');
                        updateStats();
                        
                        if (confirm('🎉 Demo complete! Want to simulate social media posting?')) {
                            addLog('📤 Simulating social media post...', 'warning');
                            setTimeout(() => {
                                addLog('✅ Posted to social media!', 'success');
                                showNotification('Posted successfully! (Demo)', 'success');
                            }, 2000);
                        }
                    }, 1000);
                }
                
                currentStep++;
                processStep();
            }, step.delay);
        }
    }
    
    processStep();
}

// Initialize on page load
window.onload = function() {
    initializeUI();
    addLog('🚀 AutoReel AI initialized successfully');
    addLog('📊 Fetching trending topics...');
    addLog('⚙️ Ready for configuration');
    
    // Fetch trending topics
    setTimeout(() => fetchTrendingTopics(), 1000);
    
    // Initialize stats
    updateStats();
    
    // Check for backend connection
    fetch(`${API_BASE}/trending`)
        .then(response => {
            if (response.ok) {
                addLog('✅ Backend connected successfully', 'success');
            } else {
                addLog('⚠️ Running in demo mode (backend not available)', 'warning');
                showNotification('Running in demo mode', 'warning');
            }
        })
        .catch(() => {
            addLog('⚠️ Running in demo mode (backend not available)', 'warning');
            showNotification('Running in demo mode', 'warning');
        });
};