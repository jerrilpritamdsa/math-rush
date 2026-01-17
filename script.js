// ---------- HARD GAME ENTRY GUARD ----------


const fromModePage = sessionStorage.getItem('gameStarted');

if (!fromModePage) {
    window.location.replace('choose_mode.html');
}



const questionEl = document.getElementById('questionText');
const answerInput = document.getElementById('answerInput');
const submitBtn = document.getElementById('submitBtn');
const timerText = document.getElementById('timerText');
const saveBackBtn = document.getElementById('saveBackBtn');
let scoreEl;
saveBackBtn.addEventListener('click', () => {
    sessionStorage.removeItem('gameStarted');
    localStorage.removeItem('savedScore');
    window.location.href = 'choose_mode.html';
});



const selectionBanner = document.getElementById('selectionBanner');

const difficultyLabel =
    localStorage.getItem('gameDifficultyLabel') || 'Medium';

let gameFunction =
    localStorage.getItem('gameFunction') || 'addition';
    
const isRandomMode = gameFunction === 'random';

let score =
    parseInt(localStorage.getItem('savedScore')) || 0;
    // ---------- RELOAD PENALTY CHECK ----------
if (sessionStorage.getItem('freshStart')) {
    // Player just arrived from the menu. Safe!
    sessionStorage.removeItem('freshStart'); 
} else {
    // 'freshStart' is missing, so this must be a reload.
    // Apply penalty (e.g., -10 points)
    score -= 10; 
    localStorage.setItem('savedScore', score);
}
// ------------------------------------------

function animateScore(isPositive) {
    const scoreEl = document.getElementById('score');
    if (!scoreEl) return;

    scoreEl.classList.remove('score-positive', 'score-negative');

    // Force reflow to retrigger animation
    void scoreEl.offsetWidth;

    scoreEl.classList.add(isPositive ? 'score-positive' : 'score-negative');

    setTimeout(() => {
        scoreEl.classList.remove('score-positive', 'score-negative');
    }, 300);
}



const bannerText = document.getElementById('bannerText');

function updateBanner() {
    bannerText.innerHTML = `
      You have selected <strong>${gameFunction.toUpperCase()}</strong> |
      <strong>${difficultyLabel}</strong> |
      Score: <span id="score">${score}</span>
    `;

    // re-bind score element AFTER render
    scoreEl = document.getElementById('score');
}





updateBanner();



let timeElapsed = 0;
let timerInterval;


const difficulty = parseInt(localStorage.getItem('gameDifficulty')) || 1;

/* ---------- helpers ---------- */
const superscriptMap = {
    0:'⁰',1:'¹',2:'²',3:'³',4:'⁴',
    5:'⁵',6:'⁶',7:'⁷',8:'⁸',9:'⁹'
};

function toSup(n){
    return n.toString().split('').map(d => superscriptMap[d]).join('');
}

function overline(num){
    return num.toString().split('').map(ch => ch + '\u0305').join('');
}




const rand = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const randPts = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

/* ---------- FUNCTIONS ---------- */
const functions = {

addition: {
    levels: {
        1:{a:[0,9],b:[0,9],gain:[2,8],loss:[2,6]},
        2:{a:[10,49],b:[10,49],gain:[8,14],loss:[6,10]},
        3:{a:[50,100],b:[50,100],gain:[14,20],loss:[10,14]},
        4:{a:[101,1000],b:[101,1000],gain:[20,26],loss:[14,18],neg:true},
        5:{a:[10,1000],b:[10,1000],gain:[38,50],loss:[26,30],decimals:2,neg:true}
    },
    generate(d){
        const c = this.levels[d];
        let a = rand(...c.a), b = rand(...c.b);

        if (c.neg) {
            a *= Math.random() < 0.5 ? -1 : 1;
            b *= Math.random() < 0.5 ? -1 : 1;
        }
        if (c.decimals) {
            a = +(a + Math.random()).toFixed(c.decimals);
            b = +(b + Math.random()).toFixed(c.decimals);
        }
        return { text:`${a} + ${b}`, ans:a + b, c };
    },
    check(ans, guess){ return Math.abs(ans - guess) < 0.01; }
},

subtraction: {
    levels: {
        1:{a:[0,9],b:[0,9],gain:[2,8],loss:[2,6]},
        2:{a:[10,49],b:[10,49],gain:[8,14],loss:[6,10]},
        3:{a:[50,100],b:[50,100],gain:[14,20],loss:[10,14]},
        4:{a:[101,1000],b:[101,1000],gain:[20,26],loss:[14,18],neg:true},
        5:{a:[10,1000],b:[10,1000],gain:[38,50],loss:[26,30],decimals:2,neg:true}
    },
    generate(d){
        const c = this.levels[d];
        let a = rand(...c.a), b = rand(...c.b);

        if (c.neg) {
            a *= Math.random() < 0.5 ? -1 : 1;
            b *= Math.random() < 0.5 ? -1 : 1;
        }
        if (c.decimals) {
            a = +(a + Math.random()).toFixed(c.decimals);
            b = +(b + Math.random()).toFixed(c.decimals);
        }
        return { text:`${a} - ${b}`, ans:a - b, c };
    },
    check(ans, guess){ return Math.abs(ans - guess) < 0.01; }
},

multiplication: {
    levels: {
        1:{a:[2,9],b:[2,9],gain:[2,8],loss:[2,6]},
        2:{a:[11,20],b:[2,9],gain:[8,14],loss:[6,10]},
        3:{a:[10,99],b:[2,9],gain:[14,20],loss:[10,14]},
        4:{a:[10,99],b:[10,99],gain:[20,26],loss:[14,18]},
        5:{a:[100,999],b:[100,999],gain:[38,50],loss:[26,30]}
    },
    generate(d){
        const c = this.levels[d];
        const a = rand(...c.a), b = rand(...c.b);
        return { text:`${a} × ${b}`, ans:a * b, c };
    },
    check(ans, guess){ return Math.abs(ans - guess) < 0.001; }
},

division: {
    levels: {
        1:{dividend:[10,99], divisor:[2,5], gain:[2,8], loss:[2,6], tol:0},
        2:{dividend:[10,99], divisor:[6,10], gain:[8,14], loss:[6,10], tol:0},
        3:{dividend:[10,999], divisor:[11,20], gain:[14,20], loss:[10,14], tol:0},
        4:{dividend:[100,999], divisor:[21,50], gain:[20,26], loss:[14,18], tol:0},
        5:{dividend:[100,9999], divisor:[21,100], gain:[38,50], loss:[26,30], tol:0.01}
    },
    generate(d){
        const c = this.levels[d];
        const divisor = rand(...c.divisor);
        const multiplier = rand(
            Math.ceil(c.dividend[0] / divisor),
            Math.floor(c.dividend[1] / divisor)
        );
        const dividend = divisor * multiplier;
        return { text:`${dividend} ÷ ${divisor}`, ans:multiplier, c };
    },
    check(ans, guess, c){
        return c.tol === 0
            ? Math.abs(ans - guess) < 0.001
            : Math.abs(ans - guess) <= c.tol;
    }
},

indices: {
    levels: {
        1:{gain:[2,8],loss:[2,6]},
        2:{gain:[8,14],loss:[6,10]},
        3:{gain:[14,20],loss:[10,14]},
        4:{gain:[20,26],loss:[14,18]},
        5:{gain:[38,50],loss:[26,30]}
    },
    generate(d){
        let text, ans;
        if (d === 1) {
            const a = [2,3,5][rand(0,2)];
            const b = rand(1,3);
            text = `${a}${toSup(b)}`;
            ans = a ** b;
        } else if (d === 2) {
            const base = rand(2,5);
            const rewritten = base ** rand(2,3);
            const p = rand(2,3);
            text = `${rewritten}${toSup(p)}`;
            ans = rewritten ** p;
        } else if (d === 3) {
            const base = rand(2,5);
            const p1 = rand(2,4), p2 = rand(2,4);
            text = `${base}${toSup(p1)} × ${base}${toSup(p2)}`;
            ans = base ** (p1 + p2);
        } else if (d === 4) {
            if (Math.random() < 0.5) {
                const base = rand(2,5);
                const p1 = rand(2,3), p2 = rand(2,3);
                text = `(${base}${toSup(p1)})${toSup(p2)}`;
                ans = base ** (p1 * p2);
            } else {
                const base = rand(2,10);
                text = `${base}${toSup(0)}`;
                ans = 1;
            }
        } else {
            const b1 = rand(2,5), b2 = rand(6,9);
            const p1 = rand(4,6), p2 = rand(2,4);
            text = `Which is greater: ${b1}${toSup(p1)} or ${b2}${toSup(p2)}? (1 or 2)`;
            ans = b1 ** p1 > b2 ** p2 ? 1 : 2;
        }
        return { text, ans, c:this.levels[d] };
    },
    check(ans, guess){ return ans === guess || Math.abs(ans - guess) < 0.001; }
},

squares: {
    levels: {
        1:{gain:[2,8],loss:[2,6]},
        2:{gain:[8,14],loss:[6,10]},
        3:{gain:[14,20],loss:[10,14]},
        4:{gain:[20,26],loss:[14,18]},
        5:{gain:[38,50],loss:[26,30]}
    },
    generate(d){
        let a;
        if (d === 1) a = rand(2,9);
        else if (d === 2) a = rand(11,20);
        else if (d === 3) a = rand(21,30);
        else if (d === 4) a = rand(31,125);
        else a = rand(126,499);
        return { text:`${a}${toSup(2)}`, ans:a*a, c:this.levels[d] };
    },
    check(ans, guess){ return Math.abs(ans - guess) < 0.001; }
},

cubes: {
    levels: {
        1:{gain:[2,8],loss:[2,6]},
        2:{gain:[8,14],loss:[6,10]},
        3:{gain:[14,20],loss:[10,14]},
        4:{gain:[20,26],loss:[14,18]},
        5:{gain:[38,50],loss:[26,30]}
    },
    generate(d){
        let a;
        if (d === 1) a = rand(2,5);
        else if (d === 2) a = rand(6,10);
        else if (d === 3) a = rand(11,20);
        else if (d === 4) a = rand(21,30);
        else a = rand(31,100);
        return { text:`${a}${toSup(3)}`, ans:a**3, c:this.levels[d] };
    },
    check(ans, guess){ return Math.abs(ans - guess) < 0.001; }
},

sqrt: {
    levels: {
        1:{gain:[2,8],loss:[2,6]},
        2:{gain:[8,14],loss:[6,10]},
        3:{gain:[14,20],loss:[10,14]},
        4:{gain:[20,26],loss:[14,18],tol:0.05},
        5:{gain:[38,50],loss:[26,30],tol:0.05}
    },
    generate(d){
        let num, ans;
        if (d <= 3) {
            ans = rand(d===1?2:d===2?11:31, d===1?10:d===2?30:125);
            num = ans*ans;
        } else {
            num = rand(d===4?5:10201, d===4?10000:1000000);
            while (Number.isInteger(Math.sqrt(num))) num++;
            ans = Math.sqrt(num);
        }
        return { text:`√${overline(num)}`, ans, c:this.levels[d] };
    },
    check(ans, guess, c, d){
        return d>=4
            ? Math.abs(ans-guess)<=c.tol*ans
            : Math.abs(ans-guess)<0.001;
    }
},

fractions: {
    levels: {
        1:{gain:[2,8],loss:[2,6],tol:0.02},
        2:{gain:[8,14],loss:[6,10],tol:0.05},
        3:{gain:[14,20],loss:[10,14],tol:0.05},
        4:{gain:[20,26],loss:[14,18],tol:0.05},
        5:{gain:[38,50],loss:[26,30],tol:0.08}
    },
    generate(d){
        let a,b;
        if (d===1){ a=1; b=rand(2,20); }
        else if (d===2){ a=rand(2,19); b=rand(2,20); }
        else if (d===3){ a=rand(21,50); b=rand(21,50); }
        else if (d===4){ a=rand(51,100); b=rand(51,100); }
        else { a=rand(100,999); b=rand(100,999); }
        const ans=(a/b)*100;
        return { text:`${a}/${b} as %`, ans, c:this.levels[d] };
    },
    check(ans, guess, c){ return Math.abs(ans-guess)<=c.tol*ans; }
}

};

/* ---------- RANDOM ---------- */
if (gameFunction === 'random') {
    const keys = Object.keys(functions).filter(fn => fn !== 'random');
    gameFunction = keys[rand(0, keys.length - 1)];
    updateBanner();
}

/* ---------- GAME LOOP ---------- */
function getNextQuestion(){
    if (isRandomMode) {
        const keys = Object.keys(functions);
        gameFunction = keys[rand(0, keys.length - 1)];
        updateBanner();
    }
    return functions[gameFunction].generate(difficulty);
}



function startTimer(){
    clearInterval(timerInterval);
    timeElapsed = 0;
    timerText.textContent = '00:00';

    timerInterval = setInterval(()=>{
        timeElapsed++;

        const minutes = Math.floor(timeElapsed / 60);
        const seconds = timeElapsed % 60;

        timerText.textContent =
            `${minutes.toString().padStart(2,'0')}:${seconds.toString().padStart(2,'0')}`;

        timerText.style.transform = 'scale(1.3)';
        setTimeout(()=>timerText.style.transform='scale(1)',150);

        if (timeElapsed >= 60) skipQuestion();
    },1000);
}

function skipQuestion(){
    clearInterval(timerInterval);
    answerInput.value='';
    current = getNextQuestion();
    questionEl.textContent = current.text;
    startTimer();
}

const scoreFlash = document.getElementById('scoreFlash');
let flashTimeout = null;

function showScoreFlash(amount) {
    // Clear previous flash if still visible
    if (flashTimeout) {
        clearTimeout(flashTimeout);
    }

    scoreFlash.textContent = (amount > 0 ? '+' : '') + amount;
    scoreFlash.className = amount > 0
        ? 'score-positive'
        : 'score-negative';

    scoreFlash.style.opacity = '1';

    // Hide after 2 seconds
    flashTimeout = setTimeout(() => {
        scoreFlash.style.opacity = '0';
    }, 2000);
}



function checkAnswer(){
    clearInterval(timerInterval);

    const rawInput = answerInput.value.trim();
    const fn = functions[gameFunction];

    let correct = false;

    if (rawInput !== '') {
        const guess = parseFloat(rawInput);
        if (!isNaN(guess)) {
            correct = fn.check(current.ans, guess, current.c, difficulty);
        }
    }

    const delta = correct
        ? randPts(...current.c.gain)
        : -randPts(...current.c.loss);

    score += delta;
    scoreEl.textContent = score;
    localStorage.setItem('savedScore', score);
    updateBanner();
    animateScore(delta > 0);


    // showScoreFlash(delta);

    answerInput.value = '';
    current = getNextQuestion();
    questionEl.textContent = current.text;
    startTimer();
}



submitBtn.addEventListener('click',checkAnswer);
answerInput.addEventListener('keydown',e=>{ if(e.key==='Enter') checkAnswer(); });


let current = getNextQuestion();
questionEl.textContent = current.text;
answerInput.focus();
startTimer();

