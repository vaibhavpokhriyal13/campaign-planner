// One small icon set, all drawn with the same line. Icons only decorate: the words next to them carry the meaning.
const PATHS = {
  check: "M4 10.5l4 4 8-9",
  alert: "M10 6v5M10 14v.01M10 2.5l8 14.5H2z",
  dot: "M10 7a3 3 0 100 6 3 3 0 000-6z",
  plus: "M10 4v12M4 10h12",
  list: "M4 5h12M4 10h12M4 15h8",
  chat: "M3 4h14v10H9l-4 3v-3H3z",
  close: "M5 5l10 10M15 5L5 15",
  edit: "M4 16l1-4 8-8 3 3-8 8z",
  refresh: "M16 10a6 6 0 11-2-4.5M16 3v4h-4",
  send: "M3 10l14-6-5 13-3-5z",
  pause: "M7 4v12M13 4v12",
  eye: "M2 10s3-5 8-5 8 5 8 5-3 5-8 5-8-5-8-5zM10 8a2 2 0 100 4 2 2 0 000-4z",
};

export default function Icon({ name }) {
  return (
    <svg className="icon" viewBox="0 0 20 20" aria-hidden="true">
      <path d={PATHS[name]} />
    </svg>
  );
}
