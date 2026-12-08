import { useState, type FormEvent } from "react";

const LOCATIONS = [
  "Tất cả địa điểm",
  "Hà Nội",
  "TP. Hồ Chí Minh",
  "Đà Nẵng",
  "Từ xa (Remote)",
];

export function JobSearchForm() {
  const [keyword, setKeyword] = useState("");
  const [location, setLocation] = useState(LOCATIONS[0]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
  };

  return (
    <form
      onSubmit={handleSubmit}
      role="search"
      className="flex w-full items-center gap-0 rounded-full bg-surface shadow-[0_10px_40px_rgba(0,0,0,0.08)]"
    >
      <div className="flex h-11 flex-1 items-center gap-2 px-3">
        <span aria-hidden="true" className="shrink-0 text-base text-muted">
          <svg
            viewBox="0 0 20 20"
            fill="none"
            className="size-4"
            aria-hidden="true"
          >
            <circle
              cx="8.5"
              cy="8.5"
              r="5.5"
              stroke="currentColor"
              strokeWidth="1.6"
            />
            <path
              d="m12.5 12.5 4 4"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
          </svg>
        </span>
        <input
          type="search"
          name="keyword"
          value={keyword}
          onChange={(event) => setKeyword(event.target.value)}
          placeholder="Vị trí tuyển dụng, tên công ty..."
          aria-label="Vị trí tuyển dụng, tên công ty"
          className="h-full w-full border-none bg-transparent text-sm font-semibold text-ink outline-none placeholder:font-normal placeholder:text-muted"
        />
      </div>

      <span
        aria-hidden="true"
        className="hidden h-6 w-px shrink-0 bg-[linear-gradient(0deg,#fff,#dadada_50.45%,#fff)] sm:block"
      />

      <div className="hidden h-11 shrink-0 items-center gap-2 rounded-full px-3 transition-colors hover:bg-surface-muted sm:flex">
        <span aria-hidden="true" className="text-muted">
          <svg viewBox="0 0 20 20" fill="none" className="size-4">
            <path
              d="M10 17.5s5.5-4.2 5.5-8.4A5.5 5.5 0 0 1 4.5 9.1c0 4.2 5.5 8.4 5.5 8.4Z"
              stroke="currentColor"
              strokeWidth="1.6"
            />
            <circle
              cx="10"
              cy="9"
              r="1.9"
              stroke="currentColor"
              strokeWidth="1.6"
            />
          </svg>
        </span>
        <select
          name="location"
          value={location}
          onChange={(event) => setLocation(event.target.value)}
          aria-label="Địa điểm"
          className="max-w-40 cursor-pointer appearance-none border-none bg-transparent text-sm font-medium text-ink-strong outline-none"
        >
          {LOCATIONS.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
        <span aria-hidden="true" className="text-muted">
          <svg viewBox="0 0 20 20" fill="none" className="size-3.5">
            <path
              d="m5 8 5 5 5-5"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </span>
      </div>

      <button
        type="submit"
        className="my-1 mr-1 flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-primary px-4 text-sm font-semibold text-white transition-colors hover:bg-primary-hover"
      >
        <span aria-hidden="true">
          <svg viewBox="0 0 20 20" fill="none" className="size-4">
            <circle
              cx="8.5"
              cy="8.5"
              r="5.5"
              stroke="currentColor"
              strokeWidth="1.8"
            />
            <path
              d="m12.5 12.5 4 4"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
          </svg>
        </span>
        Tìm kiếm
      </button>
    </form>
  );
}
