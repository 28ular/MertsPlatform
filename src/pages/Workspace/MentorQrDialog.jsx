import { QrCodeSvg } from "../../components/QrCodeSvg.jsx";
import cls from "../Academy/academy.module.scss";

export function MentorQrDialog({ dialogRef, qrToken, mentorName }) {
  return (
    <dialog ref={dialogRef} className={cls.modal} aria-labelledby="mentor-qr-title">
      <div className={cls.stack}>
        <div className={`${cls.row} ${cls.spread}`}>
          <h2 id="mentor-qr-title">Мой QR-код для Гиккоинов</h2>
          <button type="button" className={`${cls.button} ${cls.secondary}`} onClick={() => dialogRef.current?.close()}>
            Закрыть
          </button>
        </div>
        <p className={cls.muted}>
          Покажите этот QR-код ученику для получения благодарности за помощь ({mentorName || "Ментор"}).
        </p>
        <QrCodeSvg value={qrToken} size={220} />
      </div>
    </dialog>
  );
}
