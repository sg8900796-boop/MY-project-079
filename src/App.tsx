import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Play, Pause, SkipForward, SkipBack, Volume2, VolumeX, Terminal } from 'lucide-react';

// --- Types & Constants ---
type Point = { x: number; y: number };
type Direction = 'UP' | 'DOWN' | 'LEFT' | 'RIGHT';

const GRID_SIZE = 20;
const INITIAL_SNAKE: Point[] = [
  { x: 10, y: 10 },
  { x: 10, y: 11 },
  { x: 10, y: 12 },
];
const INITIAL_DIRECTION: Direction = 'UP';
const GAME_SPEED = 70;

const TRACKS = [
  {
    id: 1,
    title: 'DATA_STREAM_01',
    artist: 'NODE_ALPHA',
    url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3',
  },
  {
    id: 2,
    title: 'MEMORY_LEAK',
    artist: 'NODE_BETA',
    url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3',
  },
  {
    id: 3,
    title: 'KERNEL_PANIC',
    artist: 'NODE_GAMMA',
    url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3',
  },
];

export default function App() {
  // --- Music Player State ---
  const [currentTrackIndex, setCurrentTrackIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // --- Snake Game State ---
  const [snake, setSnake] = useState<Point[]>(INITIAL_SNAKE);
  const [direction, setDirection] = useState<Direction>(INITIAL_DIRECTION);
  const [food, setFood] = useState<Point>({ x: 5, y: 5 });
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [isGameOver, setIsGameOver] = useState(false);
  const [isGameRunning, setIsGameRunning] = useState(false);

  // --- Music Player Logic ---
  useEffect(() => {
    if (!audioRef.current) {
      audioRef.current = new Audio(TRACKS[currentTrackIndex].url);
      audioRef.current.loop = true;
    } else {
      audioRef.current.src = TRACKS[currentTrackIndex].url;
    }

    if (isPlaying) {
      audioRef.current.play().catch(e => console.error("Audio play failed:", e));
    }

    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
      }
    };
  }, [currentTrackIndex]);

  useEffect(() => {
    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.play().catch(e => console.error("Audio play failed:", e));
      } else {
        audioRef.current.pause();
      }
    }
  }, [isPlaying]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.muted = isMuted;
    }
  }, [isMuted]);

  const togglePlay = () => setIsPlaying(!isPlaying);
  const nextTrack = () => setCurrentTrackIndex((prev) => (prev + 1) % TRACKS.length);
  const prevTrack = () => setCurrentTrackIndex((prev) => (prev - 1 + TRACKS.length) % TRACKS.length);
  const toggleMute = () => setIsMuted(!isMuted);

  // --- Snake Game Logic ---
  const generateFood = useCallback((): Point => {
    let newFood: Point;
    while (true) {
      newFood = {
        x: Math.floor(Math.random() * GRID_SIZE),
        y: Math.floor(Math.random() * GRID_SIZE),
      };
      // eslint-disable-next-line no-loop-func
      const isOnSnake = snake.some(segment => segment.x === newFood.x && segment.y === newFood.y);
      if (!isOnSnake) break;
    }
    return newFood;
  }, [snake]);

  const resetGame = () => {
    setSnake(INITIAL_SNAKE);
    setDirection(INITIAL_DIRECTION);
    setScore(0);
    setIsGameOver(false);
    setFood(generateFood());
    setIsGameRunning(true);
    if (!isPlaying) setIsPlaying(true); // Auto-play music when starting game
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'w', 'a', 's', 'd'].includes(key)) {
        e.preventDefault(); // Prevent scrolling
      }

      if (!isGameRunning) return;

      switch (key) {
        case 'arrowup':
        case 'w':
          if (direction !== 'DOWN') setDirection('UP');
          break;
        case 'arrowdown':
        case 's':
          if (direction !== 'UP') setDirection('DOWN');
          break;
        case 'arrowleft':
        case 'a':
          if (direction !== 'RIGHT') setDirection('LEFT');
          break;
        case 'arrowright':
        case 'd':
          if (direction !== 'LEFT') setDirection('RIGHT');
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [direction, isGameRunning]);

  useEffect(() => {
    if (!isGameRunning || isGameOver) return;

    const moveSnake = () => {
      setSnake((prevSnake) => {
        const head = prevSnake[0];
        const newHead = { ...head };

        switch (direction) {
          case 'UP':
            newHead.y -= 1;
            break;
          case 'DOWN':
            newHead.y += 1;
            break;
          case 'LEFT':
            newHead.x -= 1;
            break;
          case 'RIGHT':
            newHead.x += 1;
            break;
        }

        // Check wall collision
        if (
          newHead.x < 0 ||
          newHead.x >= GRID_SIZE ||
          newHead.y < 0 ||
          newHead.y >= GRID_SIZE
        ) {
          setIsGameOver(true);
          setIsGameRunning(false);
          if (score > highScore) setHighScore(score);
          return prevSnake;
        }

        // Check self collision
        if (prevSnake.some(segment => segment.x === newHead.x && segment.y === newHead.y)) {
          setIsGameOver(true);
          setIsGameRunning(false);
          if (score > highScore) setHighScore(score);
          return prevSnake;
        }

        const newSnake = [newHead, ...prevSnake];

        // Check food collision
        if (newHead.x === food.x && newHead.y === food.y) {
          setScore(s => s + 10);
          setFood(generateFood());
        } else {
          newSnake.pop();
        }

        return newSnake;
      });
    };

    const gameInterval = setInterval(moveSnake, GAME_SPEED);
    return () => clearInterval(gameInterval);
  }, [direction, food, isGameOver, isGameRunning, score, highScore, generateFood]);


  return (
    <div className="min-h-screen bg-black text-[#0ff] font-digital flex flex-col items-center justify-center p-4 overflow-hidden relative screen-tear uppercase">
      <div className="static-noise" />
      <div className="scanlines" />

      <div className="z-10 w-full max-w-5xl grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">
        
        {/* Left Panel */}
        <div className="flex flex-col gap-6 lg:col-span-1">
          <div className="border-2 border-[#f0f] p-4 bg-black relative shadow-[0_0_15px_#f0f,inset_0_0_10px_#f0f]">
            <div className="absolute top-0 left-0 w-full h-1 bg-[#f0f] animate-pulse" />
            <h1 data-text="SYS.SNAKE" className="text-5xl font-digital glitch-text tracking-widest text-white mb-2">
              SYS.SNAKE
            </h1>
            <p className="text-[#0ff] text-xs tracking-widest border-b border-[#0ff] pb-2">v9.9.9 // GLITCH_ART_OVERRIDE</p>
            <p className="text-[#f0f] text-sm mt-2 animate-pulse font-bold">
              STATUS: {isGameRunning ? 'EXECUTING' : isGameOver ? 'CORE_DUMP' : 'AWAITING_INPUT'}
            </p>
          </div>

          <div className="border-2 border-[#0ff] p-4 bg-black relative shadow-[0_0_15px_#0ff,inset_0_0_10px_#0ff]">
            <div className="flex items-center gap-2 mb-4 border-b border-[#0ff] pb-2">
              <Terminal className="w-5 h-5 text-[#f0f]" />
              <h2 className="text-xl text-[#f0f] tracking-widest font-bold">METRICS_</h2>
            </div>
            <div className="space-y-4">
              <div>
                <p className="text-[#0ff] text-xs tracking-wider mb-1 opacity-70">ACTIVE_NODES</p>
                <p className="text-4xl text-[#fff] drop-shadow-[2px_2px_0px_#f0f]">
                  {score.toString().padStart(4, '0')}
                </p>
              </div>
              <div>
                <p className="text-[#0ff] text-xs tracking-wider mb-1 opacity-70">PEAK_MEMORY</p>
                <p className="text-2xl text-[#f0f] drop-shadow-[2px_2px_0px_#0ff]">
                  {highScore.toString().padStart(4, '0')}
                </p>
              </div>
            </div>
          </div>

          {/* Controls */}
          <div className="border-2 border-[#f0f] p-4 bg-black hidden lg:block shadow-[0_0_15px_#f0f,inset_0_0_10px_#f0f]">
            <h3 className="text-sm text-[#f0f] mb-3 tracking-wider border-b border-[#f0f] pb-1 font-bold">INPUT_VECTORS</h3>
            <div className="grid grid-cols-2 gap-2 text-sm text-[#0ff]">
              <div>[W] / [↑] : Y-</div>
              <div>[S] / [↓] : Y+</div>
              <div>[A] / [←] : X-</div>
              <div>[D] / [→] : X+</div>
            </div>
          </div>
        </div>

        {/* Center Panel: Game Board */}
        <div className="lg:col-span-3 flex flex-col items-center w-full">
          <div className="relative bg-black border-4 border-[#0ff] p-1 w-full max-w-[600px] aspect-square shadow-[0_0_30px_#0ff,inset_0_0_20px_#0ff]">
            <div 
              className="relative bg-black w-full h-full overflow-hidden"
            >
              {/* Grid Lines */}
              <div className="absolute inset-0 opacity-20" 
                   style={{
                     backgroundImage: 'linear-gradient(to right, #0ff 1px, transparent 1px), linear-gradient(to bottom, #0ff 1px, transparent 1px)',
                     backgroundSize: `${100/GRID_SIZE}% ${100/GRID_SIZE}%`
                   }} 
              />

              {/* Food */}
              <div
                className="absolute bg-[#f0f] shadow-[0_0_15px_#f0f]"
                style={{
                  width: `${100/GRID_SIZE}%`,
                  height: `${100/GRID_SIZE}%`,
                  left: `${(food.x / GRID_SIZE) * 100}%`,
                  top: `${(food.y / GRID_SIZE) * 100}%`,
                  animation: 'pulse 0.5s infinite alternate'
                }}
              />

              {/* Snake */}
              {snake.map((segment, index) => {
                const isHead = index === 0;
                const opacity = Math.max(0.2, 1 - (index / snake.length));
                
                return (
                  <div
                    key={`${segment.x}-${segment.y}-${index}`}
                    className={`absolute ${isHead ? 'bg-[#fff]' : 'bg-[#0ff]'}`}
                    style={{
                      width: `${100/GRID_SIZE}%`,
                      height: `${100/GRID_SIZE}%`,
                      left: `${(segment.x / GRID_SIZE) * 100}%`,
                      top: `${(segment.y / GRID_SIZE) * 100}%`,
                      opacity: isHead ? 1 : opacity,
                      boxShadow: isHead ? '0 0 10px #fff, 0 0 20px #0ff' : 'none',
                      transform: isHead ? 'scale(1.1)' : 'scale(0.9)',
                      border: isHead ? 'none' : '1px solid #000'
                    }}
                  />
                );
              })}

              {/* Overlays */}
              {!isGameRunning && !isGameOver && (
                <div className="absolute inset-0 bg-black/80 flex items-center justify-center z-20 backdrop-blur-sm">
                  <button
                    onClick={resetGame}
                    className="px-8 py-4 bg-transparent border-2 border-[#f0f] text-[#f0f] text-2xl tracking-widest hover:bg-[#f0f] hover:text-black transition-colors cursor-pointer glitch-text font-bold shadow-[0_0_20px_#f0f]"
                    data-text="EXECUTE // SEQUENCE"
                  >
                    EXECUTE // SEQUENCE
                  </button>
                </div>
              )}

              {isGameOver && (
                <div className="absolute inset-0 bg-black/90 flex flex-col items-center justify-center z-20 gap-8">
                  <div className="text-center">
                    <h2 data-text="FATAL_ERROR" className="text-6xl text-[#f0f] mb-4 glitch-text font-bold">FATAL_ERROR</h2>
                    <p className="text-[#0ff] tracking-widest text-xl">CORE_DUMP: <span className="text-white">{score}</span></p>
                  </div>
                  <button
                    onClick={resetGame}
                    className="px-8 py-4 bg-[#0ff] text-black border-2 border-[#0ff] text-2xl tracking-widest hover:bg-transparent hover:text-[#0ff] transition-colors cursor-pointer font-bold shadow-[0_0_20px_#0ff]"
                  >
                    INITIATE // RECOVERY
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Music Player */}
          <div className="w-full max-w-[600px] mt-6 bg-black border-2 border-[#f0f] p-4 relative shadow-[0_0_15px_#f0f,inset_0_0_10px_#f0f]">
            <div className="absolute top-0 right-0 w-2 h-full bg-[#f0f] animate-pulse" />
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
              
              {/* Track Info */}
              <div className="flex items-center gap-4 w-full sm:w-auto">
                <div className="w-14 h-14 bg-black border border-[#0ff] flex items-center justify-center relative overflow-hidden shrink-0 shadow-[0_0_10px_#0ff]">
                  {isPlaying && (
                    <div className="absolute inset-0 flex items-end justify-center gap-1 pb-2">
                      <div className="w-1 bg-[#0ff] animate-[bounce_0.5s_infinite] h-3" />
                      <div className="w-1 bg-[#f0f] animate-[bounce_0.7s_infinite] h-5" />
                      <div className="w-1 bg-[#0ff] animate-[bounce_0.4s_infinite] h-4" />
                    </div>
                  )}
                  <span className="text-[#f0f] text-2xl z-10 mix-blend-difference font-bold">AUDIO</span>
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-[#0ff] text-xl truncate font-bold">{TRACKS[currentTrackIndex].title}</h3>
                  <p className="text-[#f0f] text-sm truncate">SRC: {TRACKS[currentTrackIndex].artist}</p>
                </div>
              </div>

              {/* Controls */}
              <div className="flex items-center gap-4 pr-4">
                <button 
                  onClick={prevTrack}
                  className="p-2 text-[#0ff] hover:text-[#f0f] hover:bg-[#0ff]/20 transition-colors cursor-pointer border border-transparent hover:border-[#f0f]"
                >
                  <SkipBack className="w-6 h-6" />
                </button>
                
                <button 
                  onClick={togglePlay}
                  className="w-14 h-14 bg-black border-2 border-[#0ff] flex items-center justify-center text-[#0ff] hover:bg-[#0ff] hover:text-black transition-colors cursor-pointer shadow-[0_0_10px_#0ff]"
                >
                  {isPlaying ? <Pause className="w-6 h-6 fill-current" /> : <Play className="w-6 h-6 fill-current ml-1" />}
                </button>

                <button 
                  onClick={nextTrack}
                  className="p-2 text-[#0ff] hover:text-[#f0f] hover:bg-[#0ff]/20 transition-colors cursor-pointer border border-transparent hover:border-[#f0f]"
                >
                  <SkipForward className="w-6 h-6" />
                </button>

                <div className="w-px h-10 bg-[#f0f] mx-2" />

                <button 
                  onClick={toggleMute}
                  className="p-2 text-[#f0f] hover:text-[#0ff] hover:bg-[#f0f]/20 transition-colors cursor-pointer border border-transparent hover:border-[#0ff]"
                >
                  {isMuted ? <VolumeX className="w-6 h-6" /> : <Volume2 className="w-6 h-6" />}
                </button>
              </div>

            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
