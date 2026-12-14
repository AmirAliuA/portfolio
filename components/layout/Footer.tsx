import Link from "next/link";
import Image from "next/image";

export default function Footer() {
  const year = new Date().getFullYear();

  return (
    <section className="mt-12 border-t pb-6 pt-4">
      <footer className="flex w-full flex-col gap-4 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
        <div>{"\u00a9"} {year} Amir Aliu</div>

        <div className="flex items-center gap-4">
          <Link
            href="https://github.com/amiraliuks"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Open Amir Aliu GitHub profile"
            className="flex items-center"
          >
            <Image
              src="/brand/kosovo-flag.png"
              alt="Flag of Kosovo"
              width={25}
              height={18}
              className="block h-[18px] w-auto rounded-[2px] opacity-80 transition-opacity hover:opacity-100"
            />
          </Link>

          <Link
            href="https://ksal.team/"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Open KSAL Cyber Team website"
            className="flex items-center"
          >
            <Image
              src="/brand/ksal-logo.webp"
              alt="KSAL Cyber Team logo"
              width={23}
              height={18}
              className="block h-[18px] w-auto opacity-80 transition-opacity hover:opacity-100"
            />
          </Link>

          <Link
            href="https://dc38338.org/"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Open DefCon Group Prishtina DC38338 website"
            className="defcon-glitch-link flex items-center"
          >
            <span className="defcon-glitch" aria-hidden="true">
              <Image
                src="/brand/defcon-logo.webp"
                alt="DefCon Group Prishtina DC38338 logo"
                width={19}
                height={18}
                className="defcon-glitch-base block h-[18px] w-auto"
              />
            </span>
          </Link>
        </div>
      </footer>
    </section>
  );
}
