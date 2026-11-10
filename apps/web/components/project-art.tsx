export function ProjectArt({ kind }: { kind: string }) {
  return (
    <div className={`project-art ${kind}`} aria-hidden="true">
      {kind === "lights" && (
        <>
          <div className="light-arch" />
          <div className="light-desk" />
          <div className="light-orb" />
          <div className="light-controls">
            <span />
            <span />
            <span />
            <i />
          </div>
          <span className="art-word lights-word">
            A different kind
            <br />
            of atmosphere.
          </span>
        </>
      )}
      {kind === "design" && (
        <>
          <div className="design-tools">
            <i />
            <i />
            <i />
            <i />
          </div>
          <div className="design-canvas">
            <span className="design-label">MAKE ROOM FOR IDEAS</span>
            <strong>
              Something
              <br />
              <em>good.</em>
            </strong>
            <div className="design-shape" />
            <span className="design-cursor">↖ You</span>
          </div>
          <div className="design-palette">
            <i />
            <i />
            <i />
            <i />
          </div>
        </>
      )}
      {kind === "photos" && (
        <>
          <div className="photo-shot photo-one">
            <span className="mountain" />
            <i />
          </div>
          <div className="photo-shot photo-two">
            <span />
            <i />
          </div>
          <div className="photo-shot photo-three">
            <span />
            <i />
          </div>
          <span className="photo-caption">the days we keep.</span>
        </>
      )}
      {kind === "audio" && (
        <>
          <div className="audio-top">
            <span>AN IDEA IN STEREO</span>
            <i>● REC</i>
          </div>
          <div className="waveform">
            {Array.from({ length: 48 }, (_, i) => (
              <i
                key={i}
                style={{
                  height: `${Math.round(14 + Math.abs(Math.sin(i * 1.7) * Math.cos(i * 0.3)) * 80)}%`,
                }}
              />
            ))}
          </div>
          <div className="audio-bottom">
            <span>00:12.48</span>
            <div>◀ &nbsp; ▮▮ &nbsp; ▶</div>
            <span>STEREO</span>
          </div>
        </>
      )}
      {kind === "game" && (
        <>
          <div className="game-sun" />
          <div className="game-cloud cloud-one" />
          <div className="game-cloud cloud-two" />
          <div className="game-hill hill-one" />
          <div className="game-hill hill-two" />
          <div className="game-platform platform-one" />
          <div className="game-platform platform-two" />
          <div className="game-player" />
          <span className="game-spark spark-one">✦</span>
          <span className="game-spark spark-two">✦</span>
          <span className="game-text">PRESS POSSIBILITY.</span>
        </>
      )}
      {kind === "home" && (
        <>
          <div className="home-panel">
            <span className="home-greeting">A GOOD DAY AT HOME</span>
            <strong>Welcome back.</strong>
            <div className="home-grid">
              <div>
                <i>☀</i>
                <b>Living room</b>
                <span>Just right</span>
              </div>
              <div>
                <i>♧</i>
                <b>The garden</b>
                <span>A little greener</span>
              </div>
              <div>
                <i>◑</i>
                <b>Evening lights</b>
                <span>Set the mood</span>
              </div>
              <div>
                <i>↗</i>
                <b>Your routine</b>
                <span>All together</span>
              </div>
            </div>
          </div>
        </>
      )}
      {kind === "notes" && (
        <>
          <div className="notes-sidebar">
            <i />
            <i />
            <i />
            <i />
          </div>
          <div className="notes-page">
            <span>YOUR VERY OWN LITTLE CORNER</span>
            <strong>Room to think.</strong>
            <div className="notes-line" />
            <div className="notes-line short" />
            <div className="notes-board">
              <div>
                <i />
                <i />
                <i />
              </div>
              <div>
                <i />
                <i />
              </div>
              <div>
                <i />
              </div>
            </div>
          </div>
        </>
      )}
      {kind === "media" && (
        <>
          <div className="media-top">
            THE PERSONAL PICTURE HOUSE <span>✦</span>
          </div>
          <div className="media-posters">
            <div>
              <span>
                THE
                <br />
                GREAT
                <br />
                <em>OUTSIDE</em>
              </span>
              <i />
            </div>
            <div>
              <span>
                AFTER
                <br />
                <em>hours.</em>
              </span>
              <i />
            </div>
            <div>
              <span>
                A SLOW
                <br />
                <em>Sunday</em>
              </span>
              <i />
            </div>
          </div>
        </>
      )}
      {kind === "world" && (
        <>
          <div className="world-grid" />
          <div className="world-sphere" />
          <div className="world-cube" />
          <div className="world-cone" />
          <span className="world-label">
            ANOTHER DIMENSION
            <br />
            OF WHAT IF.
          </span>
          <div className="world-axis">
            ↑ z<br />↙ x &nbsp; → y
          </div>
        </>
      )}
    </div>
  );
}
