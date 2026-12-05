// Newsroom search box (legacy widget carried over from the previous website).
// Filters the news items on the page and shows a summary of the search.
(function () {
  const params = new URLSearchParams(window.location.search);
  const query = params.get('q');
  if (!query) return;

  const items = document.querySelectorAll('[data-news-item]');
  let matches = 0;
  items.forEach((item) => {
    const hit = item.textContent.toLowerCase().includes(query.toLowerCase());
    item.hidden = !hit;
    if (hit) matches += 1;
  });

  document.getElementById('q').value = query;
  const searchSummary = document.getElementById('search-summary');
  searchSummary.textContent = '';
  searchSummary.appendChild(document.createTextNode(matches + ' result(s) for '));
  const highlightedQuery = document.createElement('strong');
  highlightedQuery.textContent = query;
  searchSummary.appendChild(highlightedQuery);
})();
