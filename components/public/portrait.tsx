import { Pattern } from "@/components/pattern";
import { initials } from "./initials";
import css from "./people.module.css";

/** Photo, or initials over the brand stripes. Pass only URLs that went through safeUrl. */
export function Portrait({ name, photo, className = "" }: { name: string; photo: string | null; className?: string }) {
  return (
    <span className={`${css.portrait} ${className}`} data-photo={!!photo}>
      {photo ? <img src={photo} alt="" loading="lazy" /> : <span className={css.initials} aria-hidden="true">{initials(name)}</span>}
      <Pattern className={css.stripes} />
    </span>
  );
}
