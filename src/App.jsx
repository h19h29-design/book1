import { useEffect, useMemo, useRef, useState } from 'react'
import { searchOpenLibraryBooks } from './lib/bookSearchApi'

const STORAGE_KEY = 'reading-community-books-v1'

const SAMPLE_BOOKS = [
  {
    id: 'sample-1',
    title: '달까지 가자',
    author: '장류진',
    status: 'reading',
    progress: 42,
  },
  {
    id: 'sample-2',
    title: '구의 증명',
    author: '최진영',
    status: 'finished',
    progress: 100,
  },
  {
    id: 'sample-3',
    title: '아몬드',
    author: '손원평',
    status: 'reading',
    progress: 68,
  },
  {
    id: 'sample-4',
    title: '작별하지 않는다',
    author: '한강',
    status: 'finished',
    progress: 100,
  },
  {
    id: 'sample-5',
    title: '죽이고 싶은 아이',
    author: '이꽃님',
    status: 'reading',
    progress: 18,
  },
]

const STATUS_LABELS = {
  reading: '읽는 중',
  finished: '완독',
}

const initialForm = {
  title: '',
  author: '',
  progress: 25,
  status: 'reading',
}

function loadBooks() {
  if (typeof window === 'undefined') {
    return SAMPLE_BOOKS
  }

  const stored = window.localStorage.getItem(STORAGE_KEY)
  if (!stored) {
    return SAMPLE_BOOKS
  }

  try {
    const parsed = JSON.parse(stored)
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed
    }
  } catch {
    // Fall back to the bundled sample set if storage is corrupted.
  }

  return SAMPLE_BOOKS
}

function clampProgress(value, status) {
  const numeric = Number.parseInt(value, 10)
  if (Number.isNaN(numeric)) {
    return status === 'finished' ? 100 : 0
  }

  if (status === 'finished') {
    return 100
  }

  return Math.min(99, Math.max(0, numeric))
}

function formatCount(value) {
  return new Intl.NumberFormat('ko-KR').format(value)
}

function formatOpenLibraryYear(value) {
  return value ?? '연도 정보 없음'
}

function App() {
  const [books, setBooks] = useState(() => loadBooks())
  const [query, setQuery] = useState('')
  const [tab, setTab] = useState('all')
  const [form, setForm] = useState(initialForm)
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState([])
  const [searchState, setSearchState] = useState('idle')
  const [searchError, setSearchError] = useState('')
  const searchAbortRef = useRef(null)

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(books))
  }, [books])

  useEffect(() => {
    return () => {
      searchAbortRef.current?.abort()
    }
  }, [])

  const filteredBooks = useMemo(() => {
    const needle = query.trim().toLowerCase()

    return books.filter((book) => {
      const statusMatch = tab === 'all' ? true : book.status === tab
      const searchMatch =
        needle.length === 0
          ? true
          : `${book.title} ${book.author}`.toLowerCase().includes(needle)

      return statusMatch && searchMatch
    })
  }, [books, query, tab])

  const readingBooks = books.filter((book) => book.status === 'reading')
  const finishedBooks = books.filter((book) => book.status === 'finished')
  const averageProgress = books.length
    ? Math.round(
        books.reduce((sum, book) => sum + Number(book.progress || 0), 0) /
          books.length,
      )
    : 0

  const handleSubmit = (event) => {
    event.preventDefault()

    const title = form.title.trim()
    const author = form.author.trim()

    if (!title || !author) {
      return
    }

    const status = form.status
    const progress = clampProgress(form.progress, status)

    const nextBook = {
      id: crypto.randomUUID(),
      title,
      author,
      status,
      progress,
    }

    setBooks((current) => [nextBook, ...current])
    setForm(initialForm)
  }

  const handleDelete = (id) => {
    setBooks((current) => current.filter((book) => book.id !== id))
  }

  const updateForm = (field, value) => {
    setForm((current) => {
      const next = { ...current, [field]: value }

      if (field === 'status' && value === 'finished') {
        next.progress = 100
      }

      if (field === 'status' && value === 'reading' && Number(next.progress) > 99) {
        next.progress = 25
      }

      return next
    })
  }

  const isInLibrary = (result) => {
    const nextTitle = result.title.trim().toLowerCase()
    const nextAuthor = result.author.trim().toLowerCase()

    return books.some((book) => {
      return (
        book.title.trim().toLowerCase() === nextTitle &&
        book.author.trim().toLowerCase() === nextAuthor
      )
    })
  }

  const handleSearch = async (event) => {
    event.preventDefault()

    const trimmedQuery = searchQuery.trim()
    if (!trimmedQuery) {
      return
    }

    searchAbortRef.current?.abort()
    const controller = new AbortController()
    searchAbortRef.current = controller

    setSearchState('loading')
    setSearchError('')

    try {
      const results = await searchOpenLibraryBooks(trimmedQuery, {
        signal: controller.signal,
      })
      setSearchResults(results)
      setSearchState('success')
    } catch (error) {
      if (error?.name === 'AbortError') {
        return
      }

      setSearchResults([])
      setSearchState('error')
      setSearchError(error instanceof Error ? error.message : '검색 중 오류가 발생했습니다.')
    }
  }

  const handleAddSearchResult = (result) => {
    if (isInLibrary(result)) {
      return
    }

    setBooks((current) => [
      {
        id: result.key || crypto.randomUUID(),
        title: result.title,
        author: result.author,
        status: 'reading',
        progress: 0,
        source: 'openlibrary',
      },
      ...current,
    ])
  }

  return (
    <main className="app-shell">
      <div className="ambient ambient-left" />
      <div className="ambient ambient-right" />

      <section className="surface">
        <header className="hero">
          <div>
            <p className="eyebrow">독서 기록을 함께 정리하는 작은 커뮤니티</p>
            <h1>독서 커뮤니티</h1>
            <p className="hero-copy">
              읽는 중인 책과 완독한 책을 한눈에 보고, 제목이나 저자로 빠르게
              찾고, 새로고침해도 그대로 이어갈 수 있습니다.
            </p>
          </div>

          <div className="hero-stats" aria-label="독서 요약">
            <article>
              <strong>{formatCount(readingBooks.length)}</strong>
              <span>읽는 중</span>
            </article>
            <article>
              <strong>{formatCount(finishedBooks.length)}</strong>
              <span>완독</span>
            </article>
            <article>
              <strong>{averageProgress}%</strong>
              <span>평균 진행률</span>
            </article>
          </div>
        </header>

        <section className="panel panel-controls" aria-label="커뮤니티 검색 및 필터">
          <label className="field" htmlFor="search-books">
            <span>책 제목 또는 저자 검색</span>
            <input
              id="search-books"
              type="search"
              placeholder="예: 한강, 아몬드"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </label>

          <div className="tabs" role="tablist" aria-label="책 상태 필터">
            {[
              { value: 'all', label: '전체' },
              { value: 'reading', label: '읽는 중' },
              { value: 'finished', label: '완독' },
            ].map((item) => (
              <button
                key={item.value}
                type="button"
                className={tab === item.value ? 'tab active' : 'tab'}
                onClick={() => setTab(item.value)}
              >
                {item.label}
              </button>
            ))}
          </div>
        </section>

        <section className="grid">
          <div className="stack">
            <section className="panel">
              <div className="section-head">
                <div>
                  <h2>읽는 중 책 목록</h2>
                  <p>지금 읽고 있는 책을 먼저 살펴보세요.</p>
                </div>
                <span className="section-count">{formatCount(readingBooks.length)}권</span>
              </div>

              <div className="book-list">
                {filteredBooks
                  .filter((book) => book.status === 'reading')
                  .map((book) => (
                    <article key={book.id} className="book-card">
                      <div className="book-topline">
                        <div>
                          <h3>{book.title}</h3>
                          <p>{book.author}</p>
                        </div>
                        <button
                          type="button"
                          className="delete-button"
                          onClick={() => handleDelete(book.id)}
                          aria-label={`${book.title} 삭제`}
                        >
                          삭제
                        </button>
                      </div>

                      <div className="progress-row">
                        <div className="progress-track" aria-hidden="true">
                          <div
                            className="progress-fill"
                            style={{ width: `${book.progress}%` }}
                          />
                        </div>
                        <span>{book.progress}%</span>
                      </div>

                      <div className="meta-row">
                        <span className="status-chip">{STATUS_LABELS[book.status]}</span>
                        <span className="meta-copy">커뮤니티에서 함께 읽는 중</span>
                      </div>
                    </article>
                  ))}

                {filteredBooks.filter((book) => book.status === 'reading').length === 0 ? (
                  <p className="empty-state">조건에 맞는 읽는 중 책이 없습니다.</p>
                ) : null}
              </div>
            </section>

            <section className="panel">
              <div className="section-head">
                <div>
                  <h2>완독 책 목록</h2>
                  <p>끝까지 읽은 책을 모아둡니다.</p>
                </div>
                <span className="section-count">{formatCount(finishedBooks.length)}권</span>
              </div>

              <div className="book-list">
                {filteredBooks
                  .filter((book) => book.status === 'finished')
                  .map((book) => (
                    <article key={book.id} className="book-card complete">
                      <div className="book-topline">
                        <div>
                          <h3>{book.title}</h3>
                          <p>{book.author}</p>
                        </div>
                        <button
                          type="button"
                          className="delete-button"
                          onClick={() => handleDelete(book.id)}
                          aria-label={`${book.title} 삭제`}
                        >
                          삭제
                        </button>
                      </div>

                      <div className="progress-row">
                        <div className="progress-track" aria-hidden="true">
                          <div className="progress-fill complete" style={{ width: '100%' }} />
                        </div>
                        <span>100%</span>
                      </div>

                      <div className="meta-row">
                        <span className="status-chip complete">{STATUS_LABELS[book.status]}</span>
                        <span className="meta-copy">완독 완료</span>
                      </div>
                    </article>
                  ))}

                {filteredBooks.filter((book) => book.status === 'finished').length === 0 ? (
                  <p className="empty-state">조건에 맞는 완독 책이 없습니다.</p>
                ) : null}
              </div>
            </section>
          </div>

          <aside className="stack">
            <section className="panel add-panel">
              <div className="section-head">
                <div>
                  <h2>책 직접 추가</h2>
                  <p>읽는 중 또는 완독 상태로 바로 넣을 수 있습니다.</p>
                </div>
              </div>

              <form className="form" onSubmit={handleSubmit}>
                <label className="field" htmlFor="book-title">
                  <span>책 제목</span>
                  <input
                    id="book-title"
                    type="text"
                    value={form.title}
                    onChange={(event) => updateForm('title', event.target.value)}
                    placeholder="책 제목"
                    maxLength={60}
                  />
                </label>

                <label className="field" htmlFor="book-author">
                  <span>저자</span>
                  <input
                    id="book-author"
                    type="text"
                    value={form.author}
                    onChange={(event) => updateForm('author', event.target.value)}
                    placeholder="저자명"
                    maxLength={40}
                  />
                </label>

                <div className="form-grid">
                  <label className="field" htmlFor="book-status">
                    <span>상태</span>
                    <select
                      id="book-status"
                      value={form.status}
                      onChange={(event) => updateForm('status', event.target.value)}
                    >
                      <option value="reading">읽는 중</option>
                      <option value="finished">완독</option>
                    </select>
                  </label>

                  <label className="field" htmlFor="book-progress">
                    <span>진행률</span>
                    <input
                      id="book-progress"
                      type="number"
                      min="0"
                      max="100"
                      step="1"
                      value={form.progress}
                      onChange={(event) => updateForm('progress', event.target.value)}
                      disabled={form.status === 'finished'}
                    />
                  </label>
                </div>

                <button type="submit" className="primary-button">
                  책 추가하기
                </button>
              </form>
            </section>

            <section className="panel search-panel">
              <div className="section-head">
                <div>
                  <h2>Open Library 도서 검색</h2>
                  <p>검색 결과를 내 서재에 바로 추가할 수 있습니다.</p>
                </div>
              </div>

              <form className="search-form" onSubmit={handleSearch}>
                <label className="field" htmlFor="ol-search">
                  <span>검색어</span>
                  <input
                    id="ol-search"
                    type="search"
                    placeholder="예: Harry Potter"
                    value={searchQuery}
                    onChange={(event) => setSearchQuery(event.target.value)}
                  />
                </label>

                <button type="submit" className="primary-button secondary">
                  검색
                </button>
              </form>

              <div className="search-status" aria-live="polite">
                {searchState === 'idle' ? (
                  <p className="empty-state">검색어를 입력하고 검색 버튼을 눌러보세요.</p>
                ) : null}
                {searchState === 'loading' ? <p className="empty-state">검색 중...</p> : null}
                {searchState === 'error' ? (
                  <p className="error-message">{searchError || '검색 중 오류가 발생했습니다.'}</p>
                ) : null}
                {searchState === 'success' && searchResults.length === 0 ? (
                  <p className="empty-state">검색 결과가 없습니다.</p>
                ) : null}
              </div>

              {searchState === 'success' && searchResults.length > 0 ? (
                <div className="search-results">
                  {searchResults.map((result) => {
                    const alreadySaved = isInLibrary(result)

                    return (
                      <article key={result.key} className="result-card">
                        <div className="result-cover" aria-hidden="true">
                          {result.coverId ? (
                            <img
                              src={`https://covers.openlibrary.org/b/id/${result.coverId}-M.jpg`}
                              alt=""
                            />
                          ) : (
                            <span>책</span>
                          )}
                        </div>

                        <div className="result-body">
                          <div className="result-copy">
                            <h3>{result.title}</h3>
                            <p>{result.author}</p>
                            <dl>
                              <div>
                                <dt>첫 출간</dt>
                                <dd>{formatOpenLibraryYear(result.firstPublishYear)}</dd>
                              </div>
                              <div>
                                <dt>ISBN</dt>
                                <dd>{result.isbn ?? '정보 없음'}</dd>
                              </div>
                            </dl>
                          </div>

                          <button
                            type="button"
                            className="secondary-button"
                            onClick={() => handleAddSearchResult(result)}
                            disabled={alreadySaved}
                          >
                            {alreadySaved ? '서재에 추가됨' : '내 서재에 추가'}
                          </button>
                        </div>
                      </article>
                    )
                  })}
                </div>
              ) : null}
            </section>
          </aside>
        </section>
      </section>
    </main>
  )
}

export default App
