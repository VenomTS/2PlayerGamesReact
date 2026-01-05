import { useEffect, useState } from "react";

export default function usePage()
{
    const [page, setPage] = useState(
        new URLSearchParams(window.location.search).get("page")
    );

    useEffect(() => {
        const handler = () => {
            setPage(new URLSearchParams(window.location.search).get("page"));
        };

        window.addEventListener("popstate", handler);
        return () => window.removeEventListener("popstate", handler);
    }, []);

    return page;
}