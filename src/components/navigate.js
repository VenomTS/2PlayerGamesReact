export function navigate(page)
{
    const url = page ? `?page=${page}` : "/";
    //new entry, state object, title, URL
    window.history.pushState({}, "", url);
    window.dispatchEvent(new PopStateEvent("popstate"));
}