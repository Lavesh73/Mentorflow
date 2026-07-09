import { LightRays } from "./ui/light-rays";
import { useTheme } from "../context/ThemeContext";
import { ThemeToggle } from "./ThemeToggle";

export function LightRaysDemo() {
  const { theme } = useTheme();

  return (
    <div className="flex flex-col items-center gap-6 p-8 w-full max-w-4xl mx-auto">
      <div className="w-full flex justify-end">
        <ThemeToggle />
      </div>
      <div className="relative h-[500px] w-full overflow-hidden rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 transition-colors">
        <div className="relative z-10 flex h-full flex-col items-center justify-center gap-4 px-6 text-center">
          <span className="text-xs font-semibold tracking-[0.35em] text-slate-800/60 uppercase dark:text-slate-200/60">
            Ambient glow
          </span>
          <h1 className="text-slate-900 dark:text-slate-50 text-4xl font-bold md:text-5xl">
            Light Rays
          </h1>
          <p className="max-w-md text-sm text-slate-800/80 md:text-base dark:text-slate-200/80">
            Drop this component into any container and it will fill the space with
            softly animated light rays shining from above.
          </p>
        </div>
        {theme === "dark" && <LightRays />}
      </div>
    </div>
  );
}
