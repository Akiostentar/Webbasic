const songImage = document.getElementById("song-cover");
const songName = document.getElementById("song-name");
const songArtist = document.getElementById("song-artist");

const songSlider = document.getElementById("slider-song");

const playpauseButton = document.getElementById("playpause-song");
const prevSongButton = document.getElementById("prev-song");
const nextSongButton = document.getElementById("next-song");

const audio = document.createElement("audio");

const file = document.getElementById("file"); // file uploader
const canvas = document.getElementById("canvas"); // the tag we draw our visualizer to
const ctx = canvas.getContext("2d"); // allows us to draw to the canvas

const volumeSlider = document.getElementById('slider-volume');
const muteBtn = document.getElementById('mute-song');

let lastVolume = 1;

// Audio Visualizer
function fitCanvas() {
    const ratio = window.devicePixelRatio || 1;
    const box = canvas.getBoundingClientRect();

    canvas.width = Math.round(box.width * ratio);
    canvas.height = Math.round(box.height * ratio);

    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
}

window.addEventListener("resize", fitCanvas);

let songs = [];

let audioCtx; // lets us interact with the browser's audio
let analyzer; // the audio analyzer!
let data; // frequency data
let currentSongIndex = 0;

const jsmediatags = window.jsmediatags;

// Main Audio Player
document.querySelector("input").addEventListener("change", (event) => {
    const file = event.target.files[0];
    document.getElementById("music-player").classList.remove("hidden")
    document.getElementById("introduction").classList.add("hidden")

    fitCanvas();

    if (songs.length > 0) {
        URL.revokeObjectURL(songs[0].audio);

        if (songs[0].image.startsWith("blob:")) {
            URL.revokeObjectURL(songs[0].image);
        };
    };

    const audiourl = URL.createObjectURL(file);

    jsmediatags.read(file, {
        onSuccess: function(tag){
            let coverPath = "music/placeholder.jpg";

            if(tag.tags.picture){
                const data = tag.tags.picture.data;
                const format = tag.tags.picture.format;
                const byteArray = new Uint8Array(data);
                const blob = new Blob([byteArray], { type: format });
                let base64string = "";

                coverPath = URL.createObjectURL(blob);
            }

            const title = tag.tags.title || file.name.replace(/\.[^/.]+\$ /, "");
            const artist = tag.tags.artist || "Unknown Artist";
            songs = [{
                image: coverPath,
                name: title,
                artist: artist,
                audio: audiourl,
            }];
            
            updateSong();
        },


        onError: function(error){
            console.log(error);

            songs = [{
                image: "music/placeholder.jpg",
                name: file.name.replace(/\.[^/.]+\$/, ""),
                artist: "Unknown Artist",
                audio: audiourl,
            }];
            updateSong();
        }
    })
})



// prevSongButton.addEventListener("click", () => {
//     if (currentSongIndex == 0) {
//         return;
//     }
//     currentSongIndex--;
//     updateSong(); 
// })

// nextSongButton.addEventListener("click", () => {
//     if (currentSongIndex == songs.length - 1) {
//         return;
//     }
//     currentSongIndex++;
//     updateSong();
// })

playpauseButton.addEventListener("click", () => {
    if (!audio.paused) {
        audio.pause();
        playpauseButton.classList.remove("fa-pause")
        playpauseButton.classList.add("fa-play")
    }
    else {
        audio.play();
        playpauseButton.classList.remove("fa-play")
        playpauseButton.classList.add("fa-pause")
    }
})

function updateSong() {
    
    const song = songs[currentSongIndex];
    songImage.src = song.image
    songName.innerText = song.name;
    songArtist.innerText = song.artist;

    audio.src = song.audio;
    audio.onloadedmetadata = () => {
        songSlider.value = 0;
        songSlider.max = audio.duration;
    }
    if (playpauseButton.classList.contains("fa-pause")) {
        audio.play();
    }
}

songSlider.addEventListener("change", () => {
    audio.currentTime = songSlider.value;
})

function moveSlider() {
        songSlider.value = audio.currentTime;
};

// audio.addEventListener('ended', () => {
//     currentSongIndex++;
//     updateSong();
//     audio.play();
//     playpauseButton.classList.remove("fa-play")
//     playpauseButton.classList.add("fa-pause")
// })
setInterval(moveSlider, 1000);


// Audio Visualizer
audio.onplay = () => { // upon playing the song
    if (!audioCtx) { // make sure everything is only initialized once
        audioCtx = new AudioContext(); // if the browser-audio connection doesn't exist, create it!

        const source = audioCtx.createMediaElementSource(audio); // audio source
        analyzer = audioCtx.createAnalyser();

        source.connect(analyzer); // connect analyzer to the audio 
        analyzer.connect(audioCtx.destination); // send to your speakers

        analyzer.fftSize = 8192 ; // scary fast fourier transform, the math that lets this happen
        fftSize: analyzer.smoothingTimeConstant = 0.85;

        data = new Uint8Array(analyzer.frequencyBinCount); // array of frequencies!

        console.log(draw());
    }
    audioCtx.resume();
};

function draw() { // define a function called 'draw'
    analyzer.getByteFrequencyData(data);

    ctx.clearRect(0, 0, canvas.width, canvas.height); // clear any other rectangles

    const barWidth = canvas.width / data.length; // define a bar width

    for (let i = 0; i < data.length; i++) { // loop through all frequencies in our data
        ctx.fillStyle = `hsl(${i / data.length * 360 + 5}, 80%, 60%)`;
        const height = (data[i] / 255) * canvas.height;

        ctx.fillRect(
            i * barWidth,
            canvas.height - height,
            barWidth + 2,
            height
        ); // create one bar!
    }
    requestAnimationFrame(draw)
}


// Volume Slider JS
function updateSliderFill(value) {
  const percentage = value * 100;
  volumeSlider.style.setProperty('--progress', `${percentage}%`);
}

// Adjust volume when dragging the slider
volumeSlider.addEventListener('input', (e) => {
  const val = parseFloat(e.target.value);
  audio.volume = val;
  audio.muted = val === 0;
  
  if (audio.muted) {
    muteBtn.classList.add("fa-volume-mute")
    muteBtn.classList.remove("fa-volume")
  }
  else {
    muteBtn.classList.remove("fa-volume-mute")
    muteBtn.classList.add("fa-volume")
  }
  updateSliderFill(val);
});

// Toggle mute when clicking the button
muteBtn.addEventListener('click', () => {
  if (audio.muted || audio.volume === 0) {
    audio.muted = false;
    audio.volume = lastVolume;
    volumeSlider.value = lastVolume;
    muteBtn.classList.remove("fa-volume-mute")
    muteBtn.classList.add("fa-volume")
    updateSliderFill(lastVolume);
  } else {
    audio.muted = true;
    volumeSlider.value = 0;
    muteBtn.classList.add("fa-volume-mute")
    muteBtn.classList.remove("fa-volume")
    updateSliderFill(0);
  }
});