import { useEffect, useState } from "react";

/** True on a phone-width screen, kept in sync as the window changes. */
export function useNarrowScreen(maxWidth = 768): boolean {
    const [narrow, setNarrow] = useState(() => typeof window !== "undefined" && window.innerWidth <= maxWidth);
    useEffect(() => {
        const query = window.matchMedia(`(max-width: ${maxWidth}px)`);
        const onChange = () => setNarrow(query.matches);
        onChange();
        query.addEventListener("change", onChange);
        return () => query.removeEventListener("change", onChange);
    }, [maxWidth]);
    return narrow;
}
