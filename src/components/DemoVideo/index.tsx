import useBaseUrl from '@docusaurus/useBaseUrl';
import styles from './styles.module.css';

// The recorded local demo (docs/getting-started/demo.md#video). The files live
// in static/, so useBaseUrl resolves them under baseUrl ('/docs/').
export default function DemoVideo({caption}: {caption: string}) {
  const src = useBaseUrl('/video/maglane-demo.mp4');
  const poster = useBaseUrl('/img/maglane-demo-poster.webp');
  return (
    <figure className={styles.figure}>
      <video
        className={styles.video}
        controls
        muted
        playsInline
        preload="metadata"
        poster={poster}
        width={1920}
        height={1080}
        aria-label={caption}
      >
        <source src={src} type="video/mp4" />
        <a href={src}>Download the demo video (MP4)</a>
      </video>
      <figcaption className={styles.caption}>{caption}</figcaption>
    </figure>
  );
}
