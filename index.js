const OMDB_API_KEY = "4eaa3596"; // 请替换为您的OMDB API Key

// 渲染单个电影卡片（通用：搜索结果/收藏列表）
function renderMovieCard(movie, container) {
    // 处理封面为空的情况
    const poster = movie.Poster !== "N/A" ? movie.Poster : "https://via.placeholder.com/120x180?text=No+Image";
    
    // 处理空值（避免显示undefined）
    const runtime = movie.Runtime || '未知时长';
    const actors = movie.Actors || '未知演员';
    const plot = movie.Plot || '暂无简介';
    
    // 创建卡片元素
    const card = document.createElement('div');
    card.className = 'movie-card';
    card.dataset.imdbid = movie.imdbID; // 存储唯一ID，用于收藏判断

    // 卡片内容（按要求排版：左封面 + 右[标题→时长/演员/按钮→简介]）
    card.innerHTML = `
        <img src="${poster}" alt="${movie.Title}" class="movie-poster">
        <div class="movie-info">
            <h3 class="movie-title">${movie.Title} (${movie.Year || '未知年份'})</h3>
            
            <div class="movie-meta">
                <span class="movie-runtime">${runtime}</span>
                <span class="movie-actors">演员：${actors}</span>
                ${container.id === 'movie-results' ? 
                    `<button class="favorite-btn" onclick="addToWatchlist('${movie.imdbID}')">收藏到Watchlist</button>` : 
                    `<button class="favorite-btn" onclick="removeFromWatchlist('${movie.imdbID}')">取消收藏</button>`
                }
            </div>
            
            <p class="movie-plot">${plot}</p>
        </div>
    `;

    container.appendChild(card);
}

// 同时更新addToWatchlist函数，保存时长和演员信息（否则收藏页看不到）
function addToWatchlist(imdbID) {
    // 从localStorage获取已收藏的电影（若无则为空数组）
    let watchlist = JSON.parse(localStorage.getItem('movieWatchlist')) || [];
    
    // 先获取该电影的完整信息（避免重复请求，直接从DOM读取）
    const movieCard = document.querySelector(`.movie-card[data-imdbid="${imdbID}"]`);
    const title = movieCard.querySelector('.movie-title').textContent;
    const year = title.match(/\((\d+)\)/) ? title.match(/\((\d+)\)/)[1] : '未知'; // 从标题提取年份
    const runtime = movieCard.querySelector('.movie-runtime').textContent;
    const actors = movieCard.querySelector('.movie-actors').textContent.replace('演员：', '');
    const plot = movieCard.querySelector('.movie-plot').textContent;
    const poster = movieCard.querySelector('.movie-poster').src;

    // 检查是否已收藏，避免重复
    const isAlreadyAdded = watchlist.some(m => m.imdbID === imdbID);
    if (isAlreadyAdded) {
        alert('该影片已在收藏列表中！');
        return;
    }

    // 添加到数组并保存到localStorage（新增runtime和actors）
    watchlist.push({ imdbID, title, year, runtime, actors, plot, poster });
    localStorage.setItem('movieWatchlist', JSON.stringify(watchlist));
    alert('收藏成功！');
}

// 更新renderWatchlist函数，传递时长和演员信息
function renderWatchlist() {
    const watchlistContainer = document.getElementById('watchlist-results');
    watchlistContainer.innerHTML = '';

    const watchlist = JSON.parse(localStorage.getItem('movieWatchlist')) || [];
    
    // 无收藏时显示提示
    if (watchlist.length === 0) {
        watchlistContainer.innerHTML = `<div class="empty-message">你的收藏列表为空，快去搜索并收藏影片吧！</div>`;
        return;
    }

    // 遍历收藏列表，渲染每个卡片
    watchlist.forEach(movie => {
        // 构造和API返回格式一致的对象，复用renderMovieCard函数
        const movieObj = {
            imdbID: movie.imdbID,
            Title: movie.title.replace(` (${movie.year})`, ''), // 去掉标题里的年份
            Year: movie.year,
            Runtime: movie.runtime,
            Actors: movie.actors,
            Plot: movie.plot,
            Poster: movie.poster
        };
        renderMovieCard(movieObj, watchlistContainer);
    });
}

// 搜索电影
async function searchMovies() {
    const searchInput = document.getElementById('search-input');
    const movieResultsContainer = document.getElementById('movie-results');
    const searchTerm = searchInput.value.trim();

    movieResultsContainer.innerHTML = ''; // 清空之前的搜索结果

    if (!searchTerm) {
        movieResultsContainer.innerHTML = '<div class="empty-message">请输入电影名称进行搜索！</div>';
        return;
    }

    try {
        // 搜索电影 (只获取基础信息，如Title, Year, imdbID, Type, Poster)
        const searchResponse = await fetch(`https://www.omdbapi.com/?s=${encodeURIComponent(searchTerm)}&apikey=${OMDB_API_KEY}`);
        const searchData = await searchResponse.json();

        if (searchData.Response === "True" && searchData.Search) {
            // 循环遍历搜索结果，并为每个电影获取详细信息
            for (const movie of searchData.Search) {
                const detailResponse = await fetch(`https://www.omdbapi.com/?i=${movie.imdbID}&apikey=${OMDB_API_KEY}`);
                const detailData = await detailResponse.json();

                if (detailData.Response === "True") {
                    renderMovieCard(detailData, movieResultsContainer);
                }
            }
        } else {
            movieResultsContainer.innerHTML = `<div class="empty-message">没有找到关于 "${searchTerm}" 的电影。</div>`;
        }
    } catch (error) {
        console.error('搜索电影时发生错误:', error);
        movieResultsContainer.innerHTML = '<div class="empty-message">搜索失败，请稍后再试。</div>';
    }
}

// 事件监听器
document.addEventListener('DOMContentLoaded', () => {
    const searchBtn = document.getElementById('search-btn');
    const searchInput = document.getElementById('search-input');
    const movieResultsContainer = document.getElementById('movie-results');

    // 仅在index.html页面加载搜索功能
    if (searchBtn && searchInput && movieResultsContainer) {
        searchBtn.addEventListener('click', searchMovies);

        searchInput.addEventListener('keypress', (event) => {
            if (event.key === 'Enter') {
                searchMovies();
            }
        });

        // 页面加载时自动搜索最近一次的关键字（可选）
        // const lastSearchTerm = localStorage.getItem('lastSearchTerm');
        // if (lastSearchTerm) {
        //     searchInput.value = lastSearchTerm;
        //     searchMovies();
        // }
    }

    // 在watchlist.html页面加载收藏列表
    if (document.getElementById('watchlist-results')) {
        renderWatchlist();
    }
});