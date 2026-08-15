import {
  useEffect,
  useState,
} from "react";

const themes = [
  {
    id: "green",
    name: "Saudi Green",
    color: "#087A55",
  },
  {
    id: "blue",
    name: "Royal Blue",
    color: "#2563EB",
  },
  {
    id: "gold",
    name: "Luxury Gold",
    color: "#B5893F",
  },
  {
    id: "purple",
    name: "Royal Purple",
    color: "#7C3AED",
  },
];

export default function ThemeSwitcher() {
  const [theme, setTheme] = useState(
    () =>
      localStorage.getItem("hotel-theme") ||
      "green"
  );

  useEffect(() => {
    document.documentElement.setAttribute(
      "data-theme",
      theme
    );

    localStorage.setItem(
      "hotel-theme",
      theme
    );
  }, [theme]);

  return (
    <div className="flex items-center gap-2">
      {themes.map((item) => (
        <button
          key={item.id}
          type="button"
          title={item.name}
          aria-label={`Change theme to ${item.name}`}
          onClick={() => setTheme(item.id)}
          className={`h-6 w-6 rounded-full transition-all ${
            theme === item.id
              ? "scale-110 ring-2 ring-gray-400 ring-offset-2"
              : "hover:scale-110"
          }`}
          style={{
            backgroundColor: item.color,
          }}
        />
      ))}
    </div>
  );
}