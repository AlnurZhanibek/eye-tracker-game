import { useState, useCallback, useMemo } from "react";
import {
  WebgazerProvider,
  CalibrationScreen,
  useGazeElement,
  useGazeTracking,
} from "@webgazer-ts/react";
import type { CalibrationResult } from "@webgazer-ts/react";
import "./App.css";

type GamePhase = "calibration" | "playing" | "destroyed";

const DWELL_TIME_MS = 5000;

function GazeCursor() {
  const gaze = useGazeTracking();

  console.log(gaze);

  if (!gaze) return null;

  return (
    <>
      <div className="gaze-cursor" style={{ left: gaze.x, top: gaze.y }} />
      <div className="gaze-debug">
        x: {Math.round(gaze.x)}, y: {Math.round(gaze.y)}
      </div>
    </>
  );
}

function Asteroid({ onDestroyed }: { onDestroyed: () => void }) {
  const { ref, isLooking, dwellTime } = useGazeElement<HTMLDivElement>({
    threshold: 150,
    minDwellTime: DWELL_TIME_MS,
    onDwell: onDestroyed,
  });

  const progress = Math.min(dwellTime / DWELL_TIME_MS, 1);
  const circumference = 2 * Math.PI * 90;
  const strokeOffset = circumference * (1 - progress);

  const glowIntensity = progress * 30;
  const shakeIntensity = progress > 0.7 ? (progress - 0.7) * 20 : 0;

  const asteroidStyle = useMemo(
    () => ({
      filter: isLooking
        ? `drop-shadow(0 0 ${glowIntensity}px #ff4400) drop-shadow(0 0 ${glowIntensity * 2}px #ff220066)`
        : undefined,
      animation:
        shakeIntensity > 0
          ? `shake ${0.1 - progress * 0.04}s infinite`
          : undefined,
    }),
    [isLooking, glowIntensity, shakeIntensity, progress],
  );

  return (
    <div className="asteroid-container" ref={ref}>
      <svg className="progress-ring" viewBox="0 0 200 200">
        <circle
          className="progress-ring-bg"
          cx="100"
          cy="100"
          r="90"
          strokeDasharray={circumference}
        />
        <circle
          className="progress-ring-fill"
          cx="100"
          cy="100"
          r="90"
          strokeDasharray={circumference}
          strokeDashoffset={strokeOffset}
          style={{
            opacity: isLooking ? 1 : 0.3,
            filter: `drop-shadow(0 0 6px ${isLooking ? "#ff4400" : "#444"})`,
          }}
        />
      </svg>

      <div className="asteroid" style={asteroidStyle}>
        <svg viewBox="0 0 120 120" className="asteroid-svg">
          <path
            d="M60 10 L85 20 L100 40 L110 65 L95 90 L75 105 L50 110 L25 95 L10 70 L15 45 L30 20 Z"
            className="asteroid-body"
          />
          <path d="M45 35 L55 30 L60 40 Z" className="asteroid-crater" />
          <path d="M70 55 L82 50 L85 62 L75 65 Z" className="asteroid-crater" />
          <path d="M35 65 L48 60 L50 72 L38 75 Z" className="asteroid-crater" />
          <path d="M55 80 L65 78 L63 88 L53 87 Z" className="asteroid-crater" />
        </svg>
      </div>

      <div className="timer-label">
        {isLooking
          ? `${Math.max(0, (DWELL_TIME_MS - dwellTime) / 1000).toFixed(1)}s`
          : "Look here"}
      </div>
    </div>
  );
}

function Stars() {
  const stars = useMemo(() => {
    return Array.from({ length: 80 }, (_, i) => ({
      id: i,
      left: `${Math.random() * 100}%`,
      top: `${Math.random() * 100}%`,
      size: Math.random() * 2 + 1,
      delay: Math.random() * 3,
      duration: Math.random() * 2 + 1,
    }));
  }, []);

  return (
    <div className="stars">
      {stars.map((star) => (
        <div
          key={star.id}
          className="star"
          style={{
            left: star.left,
            top: star.top,
            width: star.size,
            height: star.size,
            animationDelay: `${star.delay}s`,
            animationDuration: `${star.duration}s`,
          }}
        />
      ))}
    </div>
  );
}

function App() {
  const [phase, setPhase] = useState<GamePhase>("calibration");

  const handleCalibrationComplete = useCallback(
    (_result: CalibrationResult) => {
      // Library bug: success is always false because it checks index >= count
      // before incrementing. Completing all points is sufficient.
      setPhase("playing");
    },
    [],
  );

  const handleDestroyed = useCallback(() => {
    setPhase("destroyed");
  }, []);

  const handleRestart = useCallback(() => {
    setPhase("calibration");
  }, []);

  return (
    <WebgazerProvider autoStart={true} showVideoPreview={true}>
      <div className="game">
        <Stars />

        {phase === "calibration" && (
          <div className="calibration-wrapper">
            <CalibrationScreen
              pointCount={9}
              pointDuration={1500}
              autoAdvance
              onComplete={handleCalibrationComplete}
              theme={{
                backgroundColor: "transparent",
                pointColor: "#ff4400",
                progressColor: "#ff8800",
                textColor: "#ffffff",
              }}
            />
          </div>
        )}

        {phase === "playing" && (
          <div className="game-scene">
            <div className="hud">
              <h1 className="game-title">ASTEROID DESTROYER</h1>
              <p className="game-instruction">
                Stare at the asteroid for 5 seconds to destroy it
              </p>
            </div>
            <Asteroid onDestroyed={handleDestroyed} />
          </div>
        )}

        {phase === "destroyed" && (
          <div className="victory-scene">
            <div className="explosion-particles">
              {Array.from({ length: 20 }, (_, i) => (
                <div
                  key={i}
                  className="particle"
                  style={
                    {
                      "--angle": `${(i * 360) / 20}deg`,
                      "--distance": `${80 + Math.random() * 120}px`,
                      "--delay": `${Math.random() * 0.2}s`,
                      "--size": `${4 + Math.random() * 8}px`,
                    } as React.CSSProperties
                  }
                />
              ))}
            </div>
            <div className="victory-content">
              <h1 className="victory-title">ASTEROID DESTROYED</h1>
              <p className="victory-subtitle">
                Your gaze reduced it to space dust
              </p>
              <button className="restart-btn" onClick={handleRestart}>
                Play Again
              </button>
            </div>
          </div>
        )}
        <GazeCursor />
      </div>
    </WebgazerProvider>
  );
}

export default App;
