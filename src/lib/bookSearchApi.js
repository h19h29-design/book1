export async function searchOpenLibraryBooks(query, { signal } = {}) {
  const trimmed = query.trim()

  if (!trimmed) {
    return []
  }

  const url = new URL('https://openlibrary.org/search.json')
  url.searchParams.set('q', trimmed)
  url.searchParams.set('limit', '10')

  const response = await fetch(url, { signal })

  if (!response.ok) {
    throw new Error('Open Library 검색에 실패했습니다.')
  }

  const data = await response.json()
  const docs = Array.isArray(data?.docs) ? data.docs : []

  return docs.map((doc) => ({
    key: doc.key ?? `${doc.title ?? 'book'}-${doc.cover_i ?? 'nocover'}`,
    title: doc.title ?? '제목 없음',
    author: Array.isArray(doc.author_name) && doc.author_name.length > 0 ? doc.author_name[0] : '저자 정보 없음',
    firstPublishYear: doc.first_publish_year ?? null,
    isbn: Array.isArray(doc.isbn) && doc.isbn.length > 0 ? doc.isbn[0] : null,
    coverId: doc.cover_i ?? null,
  }))
}
