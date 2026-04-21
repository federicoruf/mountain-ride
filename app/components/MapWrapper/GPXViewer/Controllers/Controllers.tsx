import { useGPXViewer } from "../GPCViewer.context";
import styles from "./Controllers.module.css";

export default function Controllers() {
  const {
    isTracking,
    startGPS,
    stopGPS,
    centerMap,
    reset,
  } = useGPXViewer();

  return (
    <div className={styles.controls}>
      <button
        className={styles.btnPrimary}
        onClick={isTracking ? stopGPS : startGPS}
      >
        {isTracking ? "detener GPS" : "activar GPS"}
      </button>
      <button className={styles.btnSecondary} onClick={centerMap}>
        centrar
      </button>
      <button className={styles.btnSecondary} onClick={reset}>
        resetear
      </button>
    </div>
  );
}
