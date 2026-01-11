const App = {
    words: JSON.parse(localStorage.getItem('wt_final_db')) || [],
    filter: 'all',
    session: [],
    sessionIdx: 0,
    isShowingAnswer: false,

    init() {
        this.render();
        this.updateBadge();
        
        // Обработчик клика по карточке
        document.getElementById('main-card').addEventListener('click', (e) => {
            // Не реагируем на клик по кнопкам
            if (e.target.classList.contains('btn')) return;
            this.toggleCard();
        });
    },

    switch(id, el) {
        document.querySelectorAll('section').forEach(s => s.classList.add('hidden'));
        document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
        document.getElementById('scr-' + id).classList.remove('hidden');
        el.classList.add('active');
        
        if(id === 'list') this.render();
        if(id === 'train') this.startTrain();
    },

    setFilter(f, el) {
        document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
        el.classList.add('active');
        this.filter = f;
        this.render();
    },

    saveManual() {
        const en = document.getElementById('in-en').value.trim();
        const ru = document.getElementById('in-ru').value.trim();
        if(en && ru) {
            this.addWords([{en, ru}]);
            document.getElementById('in-en').value = '';
            document.getElementById('in-ru').value = '';
            alert("Слово добавлено!");
        } else {
            alert("Заполните оба поля!");
        }
    },

    handleExcel(e) {
        const file = e.target.files[0];
        if(!file) return;
        const reader = new FileReader();
        reader.onload = (evt) => {
            try {
                const data = new Uint8Array(evt.target.result);
                const wb = XLSX.read(data, {type: 'array'});
                const sheet = wb.Sheets[wb.SheetNames[0]];
                const rows = XLSX.utils.sheet_to_json(sheet, {header: 1});
                
                const newWords = [];
                rows.forEach(r => {
                    if(r[0] && r[1]) newWords.push({en: String(r[0]).trim(), ru: String(r[1]).trim()});
                });
                
                this.addWords(newWords);
                alert(`Импортировано: ${newWords.length}`);
                this.switch('list', document.querySelectorAll('.nav-item')[0]);
            } catch(err) {
                alert("Ошибка при чтении файла!");
            }
        };
        reader.readAsArrayBuffer(file);
    },

    addWords(arr) {
        arr.forEach(item => {
            if(!this.words.some(w => w.en.toLowerCase() === item.en.toLowerCase())) {
                this.words.push({
                    id: Date.now() + Math.random(),
                    en: item.en,
                    ru: item.ru,
                    isPriority: false
                });
            }
        });
        this.sync();
    },

    render() {
        const container = document.getElementById('words-list-container');
        const data = this.filter === 'all' ? this.words : this.words.filter(w => w.isPriority);
        
        container.innerHTML = data.map(w => `
            <div class="card word-item ${w.isPriority ? 'priority' : ''}">
                <div>
                    <strong style="font-size:1.1rem">${w.en}</strong><br>
                    <span style="color:#666">${w.ru}</span>
                </div>
                <i class="fas fa-trash" style="color:#ddd; cursor:pointer" onclick="App.delete(${w.id})"></i>
            </div>
        `).join('') || `<p style="text-align:center; color:#aaa; margin-top:40px;">В этом списке пока ничего нет</p>`;
    },

    delete(id) {
        if(confirm("Удалить слово?")) {
            this.words = this.words.filter(w => w.id !== id);
            this.sync();
            this.render();
        }
    },

    sync() {
        localStorage.setItem('wt_final_db', JSON.stringify(this.words));
        this.updateBadge();
    },

    updateBadge() {
        document.getElementById('badge-prio').innerText = this.words.filter(w => w.isPriority).length;
    },

    // ТРЕНИРОВКА - БЕЗ АНИМАЦИИ
    startTrain() {
        const priorityList = this.words.filter(w => w.isPriority);
        this.session = priorityList.length > 0 ? priorityList : [...this.words];
        
        if(this.session.length === 0) {
            alert("Ваш словарь пуст!");
            this.switch('add', document.querySelectorAll('.nav-item')[2]);
            return;
        }

        this.session.sort(() => Math.random() - 0.5);
        this.sessionIdx = 0;
        this.isShowingAnswer = false;
        this.updateCard();
    },

    updateCard() {
        if(this.sessionIdx >= this.session.length) {
            alert("Тренировка окончена!");
            this.switch('list', document.querySelectorAll('.nav-item')[0]);
            return;
        }
        const w = this.session[this.sessionIdx];
        
        document.getElementById('q-text').innerText = w.en;
        document.getElementById('a-text').innerText = w.ru;
        document.getElementById('train-counter').innerText = `${this.sessionIdx + 1} / ${this.session.length}`;
        
        // Всегда показываем английское слово сначала
        this.showQuestion();
    },

    toggleCard() {
        if (this.isShowingAnswer) {
            this.showQuestion();
        } else {
            this.showAnswer();
        }
    },

    showQuestion() {
        this.isShowingAnswer = false;
        document.getElementById('card-label').innerText = 'ENGLISH';
        document.getElementById('card-label').style.color = '#aaa';
        document.getElementById('answer-section').style.display = 'none';
        document.getElementById('card-hint').style.display = 'block';
    },

    showAnswer() {
        this.isShowingAnswer = true;
        document.getElementById('card-label').innerText = 'ПЕРЕВОД';
        document.getElementById('card-label').style.color = 'var(--primary)';
        document.getElementById('answer-section').style.display = 'block';
        document.getElementById('card-hint').style.display = 'none';
    },

    handleTrain(known, e) {
        e.stopPropagation();
        const wordId = this.session[this.sessionIdx].id;
        const target = this.words.find(w => w.id === wordId);
        
        if(target) {
            target.isPriority = !known;
            this.sync();
        }

        this.sessionIdx++;
        this.isShowingAnswer = false;
        this.updateCard();
    }
};

App.init();
