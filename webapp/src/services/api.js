async function request(path, { method = 'GET', body, token } = {}) {
  const headers = {};
  if (token) headers.Authorization = 'Bearer ' + token;
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const response = await fetch(path, {
    method, headers, redirect: 'error', credentials: 'same-origin',
    body: body === undefined ? undefined : JSON.stringify(body)
  });
  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    const error = new Error(data.error || 'The request failed. Please try again.');
    error.status = response.status;
    throw error;
  }
  return response.headers.get('Content-Type')?.includes('xml') ? response.text() : response.json();
}

export const getSite = () => request('/api/site');

export function createAdminApi(getToken) {
  const admin = (path, method, body) => request('/api/admin/' + path, { method, body, token: getToken() });
  return {
    session: () => admin('session', 'GET'),
    saveMember: member => member.id
      ? admin('people/' + encodeURIComponent(member.id), 'PUT', member)
      : admin('people', 'POST', member),
    removeMember: member => admin('people/' + encodeURIComponent(member.id), 'DELETE', { revision: member.revision }),
    bibliography: source => admin('dblp', 'POST', { source }),
    updatePaperCategories: (key, groups) => admin('papers/category', 'PUT', { key, groups }),
    addCategory: label => admin('categories', 'POST', { label }),
    removeCategory: id => admin('categories/' + encodeURIComponent(id), 'DELETE'),
    saveManualPaper: paper => paper.id
      ? admin('manual-papers/' + encodeURIComponent(paper.id), 'PUT', paper)
      : admin('manual-papers', 'POST', paper),
    removeManualPaper: paper => admin('manual-papers/' + encodeURIComponent(paper.id), 'DELETE', { revision: paper.revision }),
    importPapers: (records, group) => admin('import', 'POST', { records, group })
  };
}
