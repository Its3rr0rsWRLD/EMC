let allTracks = [];
let currentTrack = null;
let isPlaying = false;
let audio = document.getElementById('audio-element');

// DOM Elements
const searchInput = document.getElementById('search-input');
const archiveContainer = document.getElementById('archive-container');
const audioPlayer = document.querySelector('.audio-player');

// Player Elements
const playPauseBtn = document.getElementById('play-pause-btn');
const prevBtn = document.getElementById('prev-btn');
const nextBtn = document.getElementById('next-btn');
const progressBar = document.getElementById('progress-bar');
const progressContainer = document.querySelector('.player-progress-container');
const currentTrackTitle = document.getElementById('current-track-title');
const currentTrackDate = document.getElementById('current-track-date');
const volumeSlider = document.getElementById('volume-slider');
const timeCurrent = document.getElementById('time-current');
const timeTotal = document.getElementById('time-total');

async function init() {
    try {
        const response = await fetch('data.json');
        allTracks = await response.json();
        
        // Sort tracks by latestDateSaved (newest first)
        allTracks.sort((a, b) => {
            const dateA = new Date(a.latestDateSaved || 0);
            const dateB = new Date(b.latestDateSaved || 0);
            return dateB - dateA; // descending
        });
        
        // Add a unique ID to each track to differentiate songs with the same name
        allTracks.forEach((track, index) => {
            track.id = `track-${index}`;
        });
        
        // Render full archive
        renderArchive(allTracks);
        
        setupEventListeners();
    } catch (error) {
        console.error("Failed to load tracks:", error);
        archiveContainer.innerHTML = `<li class="archive-item">Error loading tracks.</li>`;
    }
}

// Function to generate the correct audio path
function getAudioUrl(track) {
    let safeName = track.name.replace('?', '_').replace('/', '_');
    return `songs/${safeName}.m4a`;
}


function renderArchive(tracks) {
    archiveContainer.innerHTML = '';
    tracks.forEach((track, index) => {
        const item = document.createElement('li');
        item.className = 'archive-item';
        item.dataset.id = track.id;
        
        // Staggered entrance animation delay (max 1.5s so users aren't waiting forever)
        const delay = Math.min(index * 0.04, 1.5);
        item.style.animationDelay = `${delay}s`;
        
        item.innerHTML = `
            <div class="track-info">
                <div class="play-hover-icon">
                    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3"></polygon></svg>
                </div>
                <div class="equalizer">
                    <div class="bar"></div>
                    <div class="bar"></div>
                    <div class="bar"></div>
                </div>
                <span class="track-name" title="${track.name}">${track.name}</span>
            </div>
            <span class="track-date">${formatDate(track.latestDateSaved)}</span>
        `;
        
        if (currentTrack && currentTrack.id === track.id) {
            item.classList.add('active');
        }

        item.addEventListener('click', () => playTrack(track));
        archiveContainer.appendChild(item);
    });
}

// Updates just the active class without re-rendering the DOM
function updateActiveTrackInDOM() {
    const items = archiveContainer.querySelectorAll('.archive-item');
    items.forEach(item => {
        if (currentTrack && item.dataset.id === currentTrack.id) {
            item.classList.add('active');
        } else {
            item.classList.remove('active');
        }
    });
}

function playTrack(track) {
    if (currentTrack === track) {
        togglePlayPause();
        return;
    }
    
    currentTrack = track;
    audio.src = getAudioUrl(track);
    
    // Slide up the audio player on first play
    audioPlayer.classList.add('visible');
    
    audio.play()
        .then(() => {
            isPlaying = true;
            updatePlayerUI();
            updateActiveTrackInDOM();
        })
        .catch(err => {
            console.warn("Failed to play local file, attempting fallback to remote URL.", err);
            audio.src = track.file;
            audio.play().then(() => {
                isPlaying = true;
                updatePlayerUI();
                updateActiveTrackInDOM();
            }).catch(e => console.error("Fallback also failed to play.", e));
        });
}

function togglePlayPause() {
    if (!currentTrack) return;
    
    if (isPlaying) {
        audio.pause();
    } else {
        audio.play();
    }
    isPlaying = !isPlaying;
    updatePlayerUI();
}

function playNext() {
    if (!currentTrack) return;
    let index = allTracks.findIndex(t => t.name === currentTrack.name);
    if (index >= 0 && index < allTracks.length - 1) {
        playTrack(allTracks[index + 1]);
    } else {
        playTrack(allTracks[0]); // Loop back to start
    }
}

function playPrev() {
    if (!currentTrack) return;
    let index = allTracks.findIndex(t => t.name === currentTrack.name);
    if (index > 0) {
        playTrack(allTracks[index - 1]);
    } else {
        playTrack(allTracks[allTracks.length - 1]);
    }
}

function updatePlayerUI() {
    if (currentTrack) {
        currentTrackTitle.textContent = currentTrack.name;
        currentTrackDate.textContent = formatDate(currentTrack.latestDateSaved);
    }
    
    if (isPlaying) {
        audioPlayer.classList.add('playing');
    } else {
        audioPlayer.classList.remove('playing');
    }
    
    playPauseBtn.innerHTML = isPlaying 
        ? `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16"></rect><rect x="14" y="4" width="4" height="16"></rect></svg>`
        : `<svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3"></polygon></svg>`;
}

function setupEventListeners() {
    // Search Functionality
    searchInput.addEventListener('input', (e) => {
        const query = e.target.value.toLowerCase();
        const filtered = allTracks.filter(track => 
            track.name.toLowerCase().includes(query) || 
            (track.latestDateSaved && track.latestDateSaved.includes(query))
        );
        renderArchive(filtered);
    });
    
    // Player Controls
    playPauseBtn.addEventListener('click', togglePlayPause);
    nextBtn.addEventListener('click', playNext);
    prevBtn.addEventListener('click', playPrev);
    
    // Audio Events for Progress Bar
    audio.addEventListener('timeupdate', () => {
        if (audio.duration) {
            const progress = (audio.currentTime / audio.duration) * 100;
            progressBar.style.width = `${progress}%`;
            timeCurrent.textContent = formatTime(audio.currentTime);
        }
    });

    audio.addEventListener('loadedmetadata', () => {
        timeTotal.textContent = formatTime(audio.duration);
    });
    
    audio.addEventListener('ended', playNext);
    
    // Click on Progress Bar to seek
    progressContainer.addEventListener('click', (e) => {
        if (audio.duration) {
            const rect = progressContainer.getBoundingClientRect();
            const pos = (e.clientX - rect.left) / rect.width;
            audio.currentTime = pos * audio.duration;
        }
    });
    
    // Volume Control
    volumeSlider.addEventListener('input', (e) => {
        audio.volume = e.target.value;
    });
}

function formatDate(dateString) {
    if (!dateString) return "--/--/----";
    const d = new Date(dateString);
    if (isNaN(d)) return dateString;
    return `${(d.getMonth() + 1).toString().padStart(2, '0')}/${d.getDate().toString().padStart(2, '0')}/${d.getFullYear()}`;
}

function formatTime(seconds) {
    if (isNaN(seconds)) return "0:00";
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${m}:${s.toString().padStart(2, '0')}`;
}

// Start application
init();
