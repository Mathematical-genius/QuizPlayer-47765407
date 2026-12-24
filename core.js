import { srAvatarCatalog } from './modules/avatar-catalog.js';
import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js";

import { getAuth, signInAnonymously, onAuthStateChanged, signInWithCustomToken } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js";

import { getFirestore, doc, getDoc, setDoc, addDoc, updateDoc, collection, query, where, getDocs, onSnapshot, deleteDoc, deleteField, writeBatch, runTransaction, serverTimestamp, increment, arrayUnion, arrayRemove, getCountFromServer, getDocFromServer, getDocsFromServer, collectionGroup, FieldPath } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";

const ANONYMOUS_NAMES = [
  "นักล่าฝัน", "บักแตงโม", "เทพทรู", "เหมียวขี้เซา", "นกฮูกกลางวัน", "เต่าสายฟ้า", "โลมาบิน", "สิงโตยิ้ม", "เพนกวินไฟ", "จิงโจ้สโลว์ไลฟ์",
  "ผู้พิชิตดาว", "มือปราบสายรุ้ง", "เงาปริศนา", "สายลมแห่งโชคชะตา", "อัศวินรัตติกาล", "จอมเวทย์ขนมหวาน", "นินจาชาเขียว", "ซามูไรสายเดี่ยว", "โจรสลัดอวกาศ", "มังกรกินจุ",
  "หมีขั้วโลกใต้", "แมวเก้าชีวิต", "ปลาทูคะนอง", "ไก่ฟ้าพญาลอ", "กุ้งเต้นแร้งกา", "หมาป่าเดียวดาย", "กระต่ายตื่นตูม", "เสือซ่อนเล็บ", "ม้าดีดกะโหลก", "หนอนหนังสือ",
  "ยอดนักสืบ", "สายลับจับบ้านเล็ก", "คนดีศรีสยาม", "ดาวTikTok", "ยูทูปเบอร์ฝึกหัด", "CEOพันล้าน", "เศรษฐีดูไบ", "อินฟลูเอนเซอร์", "เน็ตไอดอล", "ดาวสภา",
  "กาแฟขม", "ชาไข่มุก", "ส้มตำปูปลาร้า", "พิซซ่าหน้าทุเรียน", "ไอติมทอด", "ข้าวมันไก่พิเศษ", "หมูกระทะจะเยียวยาทุกสิ่ง", "ครัวซองต์", "ชีสเค้ก", "ลาเต้ไม่หวาน",
  "สายตาสั้น", "ปวดหลัง", "ออฟฟิศซินโดรม", "นอนไม่พอ", "ติดซีรีส์", "แบตหมด", "เน็ตช้า", "โหลดนาน", "404 Not Found", "กองดอง",
  "จันทร์เจ้า", "ตะวันฉาย", "สายหมอก", "ก้อนเมฆ", "ดวงดาว", "ท้องฟ้า", "ทะเล", "ภูเขา", "ป่าไม้", "แม่น้ำ",
  "นักเดินทาง", "ช่างภาพ", "เกมเมอร์", "ศิลปิน", "นักดนตรี", "นักเขียน", "นักวิทยาศาสตร์", "นักประดิษฐ์", "นักกีฬา", "ครูใหญ่",
  "พลังคลื่นเต่า", "ปล่อยพลัง", "แปลงร่าง", "ตัวแทนแห่งดวงจันทร์", "ดาบพิฆาตอสูร", "คาถาแยกเงาพันร่าง", "ธอร์ค้อนบิน", "ไอรอนแมน", "กัปตัน", "ฮัลค์",
  "รักแรกพบ", "คนโสด", "แอบชอบ", "อกหัก", "เพื่อนสนิท", "คู่จิ้น", "แฟนทิพย์", "คนคุย", "สถานะไม่ชัดเจน", "มูเตลู"
];

let lastSeenQuestionIndex = -1;

let orderedPlayerSelection = [];

let wakeLock = null;

const requestWakeLock = async () => {
  // ตรวจสอบก่อนว่าเบราว์เซอร์นี้รองรับ Wake Lock หรือไม่
  if ('wakeLock' in navigator) {
    try {
      // ส่งคำขอและเก็บ object wakeLock ไว้ในตัวแปร
      wakeLock = await navigator.wakeLock.request('screen');
      console.log('Wake Lock ทำงานแล้ว: หน้าจอจะไม่ดับเอง');

      // เพิ่ม Event Listener เผื่อกรณีที่การล็อกหลุดไปเอง (เช่น แบตใกล้หมด)
      wakeLock.addEventListener('release', () => {
        console.log('Wake Lock ถูกปิดใช้งานแล้ว');
      });

    } catch (err) {
      // กรณีที่คำขอล้มเหลว (เช่น ผู้ใช้ตั้งค่าเบราว์เซอร์ไม่อนุญาต)
      console.error(`เกิดข้อผิดพลาดในการเปิด Wake Lock: ${err.name}, ${err.message}`);
    }
  } else {
    console.warn('เบราว์เซอร์นี้ไม่รองรับ Wake Lock API');
  }
};

const releaseWakeLock = async () => {
  // ตรวจสอบว่า wakeLock กำลังทำงานอยู่หรือไม่
  if (wakeLock !== null) {
    await wakeLock.release(); // สั่งปิด
    wakeLock = null; // เคลียร์ค่าในตัวแปร
    console.log('Wake Lock ถูกปิดใช้งานแล้ว: หน้าจอกลับสู่โหมดปกติ');
  }
};

let dimTimer = null;

const inactivityTime = 60000;

function resetDimTimer() {
    // เราจะรีเซ็ตตัวนับเวลา ก็ต่อเมื่อหน้าจอยังไม่หรี่เท่านั้น
    // ถ้าหน้าจอหรี่ไปแล้ว การขยับเมาส์(ที่ไม่ได้อยู่บน Overlay) จะไม่ปลุกจอ
    if (!document.body.classList.contains('dimmed')) {
        if (dimTimer) clearTimeout(dimTimer);
        
        dimTimer = setTimeout(() => {
            // เมื่อครบ 1 นาที ให้หรี่จอ (เหมือนเดิม)
            document.body.classList.add('dimmed');
            console.log('หน้าจอหรี่แสงลงเนื่องจากไม่ใช้งาน');
        }, inactivityTime);
    }
}

function wakeUpScreen(event) {
    if (event) {
        event.stopPropagation(); // <--- คำสั่งสำคัญ: หยุดไม่ให้คลิกทะลุ
        event.preventDefault();
    }
    
    // 1. สั่งให้ Overlay หายไป
    document.body.classList.remove('dimmed'); 
    
    // 2. หลังจากปลุกจอแล้ว ให้เริ่มนับเวลาพักหน้าจอใหม่
    if (dimTimer) clearTimeout(dimTimer);
    dimTimer = setTimeout(() => {
        document.body.classList.add('dimmed');
    }, inactivityTime);
}

function stopDimTimer() {
    if (dimTimer) clearTimeout(dimTimer);
    document.body.classList.remove('dimmed');
    window.removeEventListener('mousemove', resetDimTimer);
    window.removeEventListener('mousedown', resetDimTimer);
    window.removeEventListener('touchstart', resetDimTimer);
    window.removeEventListener('keydown', resetDimTimer);
    console.log('หยุดระบบจับเวลาหรี่หน้าจอ');
}

let currentTeamQuizId = null;

let unsubscribeTeamQuizListener = null;

let localTeamPlayers = [];

let localPlayerTurnIndex = 0;

let localQuestionIndex = 0;

let localPlayerIndex = 0;

function listenForTeamQuizUpdates() {
    if (unsubscribeTeamQuizListener) unsubscribeTeamQuizListener();

    const teamQuizRef = doc(db, `artifacts/${appId}/public/data/teamQuizzes`, currentTeamQuizId);
    unsubscribeTeamQuizListener = onSnapshot(teamQuizRef, (docSnap) => {
        if (!docSnap.exists()) {
            // --- [START] นี่คือส่วนที่แก้ไขทั้งหมด ---
            sessionStorage.removeItem('activeGameSession');
            if (unsubscribeTeamQuizListener) unsubscribeTeamQuizListener();
            showMessage("กิจกรรมสิ้นสุดลงแล้ว");
            
            {
                // ถ้าเป็น student ให้กลับหน้าแรก
                showView('student');
            }
            // --- [END] สิ้นสุดส่วนที่แก้ไข ---
            return;
        }

        const gameData = docSnap.data();

        {
            if (gameData.status === 'podium' || gameData.status === 'finished') {
                if (unsubscribeTeamQuizListener) unsubscribeTeamQuizListener();
                displayTeamQuizFinalResults();
            } else if (gameData.mode === 'group') {
                const myGroup = gameData.groups[userId];
                if (!myGroup || !myGroup.isFinished) {
                     renderTeamQuizQuestion();
                }
            }
        }
    });
}

let currentInputPin = "";

function handleJoinGroupActivity() {
    currentInputPin = ""; // รีเซ็ตค่า
    updatePinDisplay(); // เคลียร์หน้าจอ
    document.getElementById('pin-entry-modal').classList.remove('hidden');
}

function updatePinDisplay() {
    const boxes = document.querySelectorAll('.pin-digit-box');
    boxes.forEach((box, index) => {
        if (index < currentInputPin.length) {
            box.textContent = currentInputPin[index];
            box.classList.add('border-indigo-500', 'bg-white');
            box.classList.remove('border-gray-300', 'bg-gray-50');
        } else {
            box.textContent = "";
            box.classList.remove('border-indigo-500', 'bg-white');
            box.classList.add('border-gray-300', 'bg-gray-50');
        }
    });
}

async function handlePinKeyPress(key) {
    if (key === 'backspace') {
        currentInputPin = currentInputPin.slice(0, -1);
    } else if (currentInputPin.length < 4) {
        currentInputPin += key;
    }

    updatePinDisplay();

    // ถ้ากรอกครบ 4 หลัก ให้ส่งทันที (Auto-submit)
    if (currentInputPin.length === 4) {
        // หน่วงเวลานิดนึงเพื่อให้ผู้ใช้เห็นเลขตัวสุดท้ายก่อน
        setTimeout(async () => {
            document.getElementById('pin-entry-modal').classList.add('hidden');
            await processJoinWithPin(currentInputPin);
            currentInputPin = ""; // รีเซ็ต
            updatePinDisplay();
        }, 300);
    }
}

async function processJoinWithPin(pin) {
    const trimmedPin = pin.trim();
    showMessage("กำลังค้นหากิจกรรม...");

    try {
        // 1. ค้นหาใน Team Quizzes
        const teamQuizzesRef = collection(db, `artifacts/${appId}/public/data/teamQuizzes`);
        const teamQuery = query(teamQuizzesRef, where("pin", "==", trimmedPin), where("status", "==", "lobby"));
        const teamSnapshot = await getDocs(teamQuery);

        if (!teamSnapshot.empty) {
            console.log("พบ Team Quiz!");
            await proceedWithTeamQuizJoin(teamSnapshot.docs[0]);
            return; 
        }

        // 2. ค้นหาใน Sync Games
        const syncGamesRef = collection(db, `artifacts/${appId}/public/data/syncGames`);
        const syncQuery = query(syncGamesRef, where("pin", "==", trimmedPin), where("status", "in", ["lobby", "question", "summary", "results"]));
        const syncSnapshot = await getDocs(syncQuery);

        if (!syncSnapshot.empty) {
            console.log("พบ Sync Game!");
            await proceedWithSyncQuizJoin(syncSnapshot.docs[0]);
            return; 
        }
        
        // 3. ถ้าไม่เจอ
        showMessage("ไม่พบกิจกรรมด้วยรหัสนี้ หรือกิจกรรมอาจเริ่มไปแล้ว");

    } catch (error) {
        console.error("Error joining activity:", error);
        showMessage("เกิดข้อผิดพลาดในการเชื่อมต่อ: " + error.message);
    }
}

async function proceedWithTeamQuizJoin(gameDoc) {
    currentTeamQuizId = gameDoc.id;
    const gameData = gameDoc.data();
    const projectRef = doc(db, `artifacts/${appId}/public/data/projects`, gameData.projectId);
    const quizRef = doc(db, `artifacts/${appId}/public/data/quizzes`, gameData.quizId);
    const [projectSnap, quizSnap] = await Promise.all([getDoc(projectRef), getDoc(quizRef)]);

    if (!projectSnap.exists() || !quizSnap.exists()) {
        throw new Error("ไม่พบข้อมูลโปรเจคหรือแบบทดสอบ");
    }
    currentQuizData = getShuffledQuiz({ id: quizSnap.id, ...quizSnap.data() });
    showTeamPlayerSelection(projectSnap.data().students, currentQuizData.topic, gameData.mode || 'team'); // ส่ง mode เข้าไปด้วย
    messageModal.classList.add('hidden');
}

async function proceedWithSyncQuizJoin(gameDoc) {
    const gameData = gameDoc.data();
    if(gameData.cardMode){showMessage('ห้องนี้รับคำตอบด้วยบัตรกระดาษ ให้นักเรียนรับบัตรจากครู');return;}
    currentLiveGameId = gameDoc.id;
    const quizRef = doc(db, `artifacts/${appId}/public/data/quizzes`, gameData.quizId);
    const quizSnap = await getDoc(quizRef);
    if (!quizSnap.exists()) throw new Error("ไม่พบข้อมูลแบบทดสอบ");
    
    const quizData = quizSnap.data();
    const projectRef = doc(db, `artifacts/${appId}/public/data/projects`, quizData.projectId);
    const projectSnap = await getDoc(projectRef);
    if (!projectSnap.exists()) throw new Error("ไม่พบข้อมูลโปรเจค");
    
    currentQuizData = gameData.shuffledQuiz;
    
    showView('student-team-join');
    window.MKMTheme?.applyRoom(gameData);
    showTeamPlayerSelection(projectSnap.data().students, quizData.topic, 'sync');
    syncAvatarSetup(currentLiveGameId,gameData.players,gameData); // ส่ง mode 'sync' เข้าไป
    
    // --- [ START: นี่คือส่วนที่แก้ไข Bug Listener ทับซ้อน ] ---
    
    // 1. ค้นหาปุ่มเดิม
    const oldBtn = document.getElementById('confirm-team-players-btn');
    
    // 2. โคลนปุ่ม (การโคลนจะลบ Event Listeners ทั้งหมดที่ติดมากับปุ่มเก่า)
    const newBtn = oldBtn.cloneNode(true);
    
    // 3. นำปุ่มใหม่ (ที่สะอาดแล้ว) ไปแทนที่ปุ่มเก่าในหน้าเว็บ
    oldBtn.parentNode.replaceChild(newBtn, oldBtn);
    
    // 4. ผูก Event Listener ที่ถูกต้อง (เพียงอันเดียว) ให้กับปุ่มใหม่
    newBtn.onclick = confirmAndJoinSyncGame; 
    
    // --- [ END: สิ้นสุดการแก้ไข ] ---

    messageModal.classList.add('hidden'); // ซ่อน pop-up "กำลังค้นหา"
}

function showTeamPlayerSelection(students, topic, mode = 'team') {
    document.getElementById('sync-avatar-picker')?.remove();
    syncAvatarDraft=null;
    studentInitialView.classList.add('hidden');
    studentJoinGameView.classList.add('hidden');
    document.getElementById('student-team-selection-view').classList.remove('hidden');
    document.getElementById('student-team-selection-view').classList.toggle('sync19-join',mode==='sync');

    // รีเซ็ตลำดับการเลือกทุกครั้งที่เปิดหน้านี้
    orderedPlayerSelection = [];

    let modeTitle = 'Team Quiz'; 
    if (mode === 'group') {
        modeTitle = 'Group Mode';
    } else if (mode === 'sync') {
        modeTitle = 'Sync Mode';
    }
    document.getElementById('team-quiz-topic').textContent = `${modeTitle}: ${topic}`;

    const listContainer = document.getElementById('team-student-list');
    if (!students || students.length === 0) {
        listContainer.innerHTML = '<p class="text-gray-500">โปรเจคนี้ยังไม่มีนักเรียน</p>';
        document.getElementById('confirm-team-players-btn').disabled = true;
        return;
    }

    // สร้างรายการพร้อม Badge สำหรับแสดงเลขลำดับ (ซ่อนไว้ก่อน)
    listContainer.innerHTML = students.map(name => `
        <label class="flex items-center justify-between p-3 rounded-md hover:bg-gray-100 cursor-pointer border border-transparent hover:border-gray-200 transition-all select-none">
            <div class="flex items-center">
                <input type="checkbox" name="team_player" value="${name}" class="h-5 w-5 rounded border-gray-300 text-cyan-600 focus:ring-cyan-500 mr-3">
                <span class="text-lg text-gray-700">${mode==='sync'?srE(mkmRosterLabel(name,students)):name}</span>
            </div>
            <span class="order-badge bg-indigo-600 text-white text-xs font-bold px-2 py-1 rounded-full hidden shadow-sm"></span>
        </label>
    `).join('');
    
    document.getElementById('confirm-team-players-btn').disabled = false;

    // เพิ่ม Event Listener ให้กับ Checkbox ทุกตัว
    const checkboxes = listContainer.querySelectorAll('input[name="team_player"]');
    checkboxes.forEach(cb => {
        cb.addEventListener('change', (e) => {
            const val = e.target.value;
            if (e.target.checked) {
                // ถ้าเลือก -> เพิ่มต่อท้ายในอาเรย์
                if (!orderedPlayerSelection.includes(val)) {
                    orderedPlayerSelection.push(val);
                }
            } else {
                // ถ้าเอาออก -> ลบออกจากอาเรย์
                orderedPlayerSelection = orderedPlayerSelection.filter(p => p !== val);
            }
            // อัปเดตตัวเลขลำดับบนหน้าจอ
            updateSelectionOrderVisuals(listContainer);
        });
    });
}

function updateSelectionOrderVisuals(container) {
    const checkboxes = container.querySelectorAll('input[name="team_player"]');
    checkboxes.forEach(cb => {
        const label = cb.closest('label');
        const badge = label.querySelector('.order-badge');
        
        if (cb.checked) {
            // หาว่าชื่อนี้อยู่อันดับที่เท่าไหร่ในอาเรย์
            const index = orderedPlayerSelection.indexOf(cb.value);
            if (index !== -1) {
                badge.textContent = `คนที่ ${index + 1}`;
                badge.classList.remove('hidden');
                // เปลี่ยนสีพื้นหลัง label ให้ดู active
                label.classList.add('bg-indigo-50', 'border-indigo-200');
            }
        } else {
            badge.classList.add('hidden');
            label.classList.remove('bg-indigo-50', 'border-indigo-200');
        }
    });
}

async function confirmAndStartTeamQuiz() {
    // ใช้รายชื่อจากตัวแปรที่เรียงลำดับไว้แล้ว
    const selectedPlayers = [...orderedPlayerSelection];

    if (selectedPlayers.length === 0) {
        showMessage("กรุณาเลือกผู้เล่นอย่างน้อย 1 คน");
        return;
    }
    
    // รีเซ็ตตัวนับทั้งหมด
    localTeamPlayers = selectedPlayers; // ลำดับในนี้จะกำหนดลำดับการเล่น
    localQuestionIndex = 0;
    localPlayerIndex = 0;
	
    const teamQuizRef = doc(db, `artifacts/${appId}/public/data/teamQuizzes`, currentTeamQuizId);
    try {
        const gameSnap = await getDoc(teamQuizRef);
        if (!gameSnap.exists()) throw new Error("ไม่พบข้อมูลเกม");
        const gameData = gameSnap.data();

        if (gameData.mode === 'group') {
            const groupPayload = { [`groups.${userId}`]: { members: localTeamPlayers, score: 0, answers: [] } };
            await updateDoc(teamQuizRef, groupPayload);
        } else {
            const initialResponses = gameData.responses || {};
            localTeamPlayers.forEach(name => {
                if (!initialResponses[name]) {
                    initialResponses[name] = { score: 0, answers: [] };
                }
            });
            await updateDoc(teamQuizRef, { responses: initialResponses });
        }
        
        document.getElementById('student-team-selection-view').classList.add('hidden');
        renderTeamQuizQuestion();
        
        const gameState = { gameId: currentTeamQuizId, mode: gameData.mode || 'team', players: localTeamPlayers, turnIndex: 0 };
        sessionStorage.setItem('activeGameSession', JSON.stringify(gameState));
        listenForTeamQuizUpdates();

    } catch (error) {
        console.error("Error confirming players:", error);
        showMessage("เกิดข้อผิดพลาดในการยืนยันผู้เล่น");
    }
}

async function renderTeamQuizQuestion() {
    // [แก้ไข] ตรวจสอบว่าทำครบทุกข้อหรือยัง
    if (localQuestionIndex >= currentQuizData.questions.length) {
        displayTeamQuizFinalResults();
        return;
    }
    
    // [แก้ไข] ดึงข้อมูลคำถามและผู้เล่นตามรอบปัจจุบัน
    const q = currentQuizData.questions[localQuestionIndex];
    const currentPlayerName = localTeamPlayers[localPlayerIndex];
    const questionType = q.questionType || currentQuizData.quizType;
    let questionTextHTML = fqFractionDisplay(q,q.stem || q.questionText);
    let optionsHTML = '';

    // (ส่วน switch case สำหรับสร้าง options เหมือนเดิม)
    switch (questionType) {
        case 'multiple_choice': case 'fill_in_with_choices':
            optionsHTML = q.options.map((opt, i) => `<div><input type="radio" id="team_opt${i}" name="team_answer" value="${i}" class="mr-2 accent-cyan-600" required><label for="team_opt${i}">${fqFractionDisplay(q,opt)}</label></div>`).join('');
            break;
        case 'true_false':
            optionsHTML = `<div><input type="radio" id="team_opt_true" name="team_answer" value="true" class="mr-2 accent-cyan-600" required><label for="team_opt_true">ใช่ / ถูก</label></div><div><input type="radio" id="team_opt_false" name="team_answer" value="false" class="mr-2 accent-cyan-600" required><label for="team_opt_false">ไม่ใช่ / ผิด</label></div>`;
            break;
        case 'short_answer': case 'fill_in_no_choices':
            optionsHTML = mkmMathField(`<textarea name="team_answer" class="w-full p-2 border border-gray-300 rounded-lg" rows="3" ${q.onetNumber ? '' : 'required'} placeholder="พิมพ์คำตอบของคุณ..."></textarea>`,false,true);
            break;
        case 'matching_item':
            optionsHTML = fqFractionRadioChoices(q,"team_answer") ?? `<select name="team_answer" class="w-full p-2 border border-gray-300 rounded-lg" required><option value="">-- เลือกคำตอบที่คู่กัน --</option>${q.allResponses.map(resp => `<option value="${resp}">${resp}</option>`).join('')}</select>`;
            break;
        default:
            optionsHTML = '<p class="text-red-500">ไม่รู้จักประเภทของคำถามนี้</p>';
            break;
    }

    studentQuizArea.innerHTML = `
        <div class="p-4 fade-in">
            <p class="text-sm text-gray-500 text-center">ข้อที่ ${localQuestionIndex + 1} / ${currentQuizData.questions.length}</p>
            <p class="text-2xl font-bold text-center text-cyan-700 my-2">ตาของ: ${currentPlayerName}</p>
            <div class="my-4 p-4 border rounded-lg bg-gray-50">
                <div class="font-semibold mb-3">
                    <p>${localQuestionIndex + 1}. ${questionTextHTML}</p>
                    ${q.imageCode ? `<div class="my-4 flex justify-center">${q.imageCode}</div>` : ''}
                </div>
                <div class="space-y-2 text-lg">${optionsHTML}</div>
            </div>
            <button id="submit-team-answer-btn" class="w-full bg-cyan-600 text-white py-3 px-4 rounded-lg font-semibold hover:bg-cyan-700">ส่งคำตอบ</button>
        </div>
    `;
    studentQuizArea.classList.remove('hidden');
    if (window.MathJax) MathJax.typesetPromise([studentQuizArea]);
    
    // เราจะใช้ handleTeamAnswerSubmit สำหรับทั้ง Team และ Group Mode เพราะ Group Mode มี Logic แยกอยู่ข้างในแล้ว
    document.getElementById('submit-team-answer-btn').addEventListener('click', handleTeamAnswerSubmit);
}

async function handleGroupAnswerSubmit() {
    const q = currentQuizData.questions[localQuestionIndex];
    const questionType = q.questionType || currentQuizData.quizType;
    let userAnswer = null;
    let isCorrect = false;

    if (questionType === 'short_answer' || questionType === 'fill_in_no_choices') {
        const textarea = document.querySelector('textarea[name="team_answer"]');
        if (!textarea || !textarea.value.trim()) { showMessage("กรุณาพิมพ์คำตอบของกลุ่ม"); return; }
        userAnswer = textarea.value.trim();
        isCorrect = await gradeShortAnswer(userAnswer, q);
    } else {
        const selectedInput = document.querySelector('[name="team_answer"]:checked, select[name="team_answer"]');
        if (!selectedInput || selectedInput.value === "") { showMessage("กรุณาเลือกคำตอบของกลุ่ม"); return; }
        userAnswer = selectedInput.value;
        switch(questionType) {
            case 'true_false': isCorrect = ((userAnswer === 'true') === q.correctAnswer); break;
            case 'matching_item': isCorrect = fqMatchingCorrect(q,userAnswer); break;
            default: isCorrect = (parseInt(userAnswer) === Number(q.correctAnswerIndex)); break;
        }
    }

    const answerRecord = { questionIndex: localQuestionIndex, isCorrect: isCorrect };
    const groupId = userId;
    const updatePayload = {
        [`groups.${groupId}.answers`]: arrayUnion(answerRecord)
    };
    if (isCorrect) {
        updatePayload[`groups.${groupId}.score`] = increment(1);
    }
    
    try {
        await updateDoc(doc(db, `artifacts/${appId}/public/data/teamQuizzes`, currentTeamQuizId), updatePayload);
        
        // [แก้ไข] เปลี่ยนไปใช้ตัวแปรกลาง และเรียกฟังก์ชันที่ถูกต้อง
        localQuestionIndex++;
        
        if (localQuestionIndex >= currentQuizData.questions.length) {
            displayTeamQuizFinalResults();
        } else {
            renderGroupModeQuestion(); // เรียกฟังก์ชันแสดงผลสำหรับ Group Mode โดยเฉพาะ
        }
        
    } catch(error) {
        console.error("Error submitting group answer:", error);
        showMessage("เกิดข้อผิดพลาดในการส่งคำตอบ");
    }
}

async function handleTeamAnswerSubmit() {
    const gameSnap = await getDoc(doc(db, `artifacts/${appId}/public/data/teamQuizzes`, currentTeamQuizId));
    if (!gameSnap.exists()) return;
    const gameData = gameSnap.data();

    // ถ้าเป็น Group Mode ให้ไปใช้ Logic เดิมของ Group Mode
    if (gameData.mode === 'group') {
        handleGroupAnswerSubmit();
        return;
    }

    // --- Logic ใหม่สำหรับ Team Mode (ทุกคนตอบทุกข้อ) ---
    const currentPlayerName = localTeamPlayers[localPlayerIndex];
    const q = currentQuizData.questions[localQuestionIndex];
    const questionType = q.questionType || currentQuizData.quizType;
    let userAnswer = null;
    let isCorrect = false;

    // (ส่วนตรวจคำตอบเหมือนเดิม)
    if (questionType === 'short_answer' || questionType === 'fill_in_no_choices') {
        const textarea = document.querySelector('textarea[name="team_answer"]');
        if (!textarea || !textarea.value.trim()) { showMessage("กรุณาพิมพ์คำตอบ"); return; }
        userAnswer = textarea.value.trim();
        isCorrect = await gradeShortAnswer(userAnswer, q); 
    } else {
        const selectedInput = document.querySelector('[name="team_answer"]:checked, select[name="team_answer"]');
        if (!selectedInput || selectedInput.value === "") { showMessage("กรุณาเลือกคำตอบ"); return; }
        userAnswer = selectedInput.value;
        switch(questionType) {
            case 'true_false': isCorrect = ((userAnswer === 'true') === q.correctAnswer); break;
            case 'matching_item': isCorrect = fqMatchingCorrect(q,userAnswer); break;
            default: isCorrect = (parseInt(userAnswer) === Number(q.correctAnswerIndex)); break;
        }
    }

    const answerRecord = { questionIndex: localQuestionIndex, isCorrect: isCorrect, answerValue: userAnswer };
    const updatePayload = { [`responses.${currentPlayerName}.answers`]: arrayUnion(answerRecord) };
    if (isCorrect) {
        updatePayload[`responses.${currentPlayerName}.score`] = increment(1);
    }
    
    try {
        await updateDoc(doc(db, `artifacts/${appId}/public/data/teamQuizzes`, currentTeamQuizId), updatePayload);
        
        // [แก้ไข] เลื่อนไปยังผู้เล่นคนถัดไป
        localPlayerIndex++;

        if (localPlayerIndex >= localTeamPlayers.length) {
            // เมื่อทุกคนตอบข้อนี้ครบแล้ว ให้ขึ้นข้อใหม่ และรีเซ็ตคนตอบเป็นคนแรก
            localQuestionIndex++;
            localPlayerIndex = 0;
        }
        
        renderTeamQuizQuestion(); // แสดงผลใหม่ (อาจจะเป็นคนถัดไปในข้อเดิม หรือคนแรกในข้อใหม่)

    } catch(error) {
        console.error("Error submitting team answer:", error);
        showMessage("เกิดข้อผิดพลาดในการส่งคำตอบ");
    }
}

async function displayTeamQuizFinalResults() {
    studentQuizArea.classList.add('hidden');
    studentResultArea.classList.remove('hidden');

    const teamQuizRef = doc(db, `artifacts/${appId}/public/data/teamQuizzes`, currentTeamQuizId);
    const docSnap = await getDoc(teamQuizRef);
    if (!docSnap.exists()) {
        studentResultArea.innerHTML = `<p class="p-4 text-center text-red-500">ไม่พบข้อมูลเกม อาจสิ้นสุดไปแล้ว</p>`;
        return;
    }
    const gameData = docSnap.data();

    let finalScores = [];
    const mode = gameData.mode || 'team';

    // --- [START] ส่วนที่แก้ไข ---
    if (mode === 'group') {
        // Logic for Group Mode: แสดงผลเฉพาะคะแนนของกลุ่มตัวเอง
        const myGroupData = gameData.groups[userId]; // userId คือ ID ของเครื่องนี้
        if (myGroupData) {
            finalScores = [{
                name: `กลุ่ม: ${localTeamPlayers.join(', ')}`, // ใช้ localTeamPlayers ที่เก็บชื่อผู้เล่นในเครื่องนี้
                score: myGroupData.score || 0
            }];
        } else {
            // กรณีฉุกเฉิน หากหาข้อมูลกลุ่มตัวเองไม่เจอ
            finalScores = [{ name: 'กลุ่มของคุณ', score: 'N/A' }];
        }
    } else {
        // Logic for Team Mode (ของเดิม)
        finalScores = localTeamPlayers.map(name => ({
            name: name,
            score: gameData.responses[name]?.score || 0
        })).sort((a, b) => b.score - a.score);
    }
    // --- [END] สิ้นสุดส่วนที่แก้ไข ---
    
    studentResultArea.innerHTML = `
        <div class="text-center p-8 bg-cyan-100 rounded-lg">
            <h3 class="text-2xl font-bold text-cyan-800">จบกิจกรรมแล้ว!</h3>
            <p class="mt-4">สรุปคะแนน:</p>
            <div class="space-y-2 mt-2 max-w-sm mx-auto">
                ${finalScores.map(res => `
                    <div class="flex justify-between text-lg p-2 bg-white/50 rounded-md">
                        <strong>${res.name}</strong>
                        <span>${res.score} คะแนน</span>
                    </div>
                `).join('')}
            </div>
            <button onclick="window.location.reload()" class="mt-6 bg-blue-600 text-white py-2 px-5 rounded-lg">กลับหน้าแรก</button>
        </div>
    `;
    
	sessionStorage.removeItem('activeGameSession');

    ;
}

let modalConfirmAction = null;

let cheatAttempts = 0;

let cheatDetectionTimeout = null;

const maxCheatAttempts = 3;

let isQuizActive = false;

let db, auth, userId;

let currentMode = 'student';

let currentProjectId = null;

let currentQuizData = null;

let currentDisplayedQuiz = null;

let quizLeaderboardSortBy = 'bestScore';

let quizLeaderboardSortOrder = 'desc';

let currentStudentName = null;

let currentStudentProjectData = null;

let confirmAction = null;

let cancelAction = null;

let quizTimerInterval = null;

let perQuestionTimerInterval = null;

let quizStartTime = null;

let currentQuestionIndex = 0;

let studentAnswersPerQuestion = [];

let currentLiveGameId = null;

let currentLiveGamePin = null;

let unsubscribeLiveGameListener = null;

let syncQuestionTimerInterval = null;

function renderGroupModeQuestion() {
    if (localQuestionIndex >= currentQuizData.questions.length) {
        displayTeamQuizFinalResults();
        return;
    }

    const q = currentQuizData.questions[localQuestionIndex];
    const questionType = q.questionType || currentQuizData.quizType;
    let questionTextHTML = fqFractionDisplay(q,q.stem || q.questionText);
    let optionsHTML = '';

    switch (questionType) {
        case 'multiple_choice': case 'fill_in_with_choices':
            optionsHTML = q.options.map((opt, i) => `<div><input type="radio" id="team_opt${i}" name="team_answer" value="${i}" class="mr-2 accent-cyan-600" required><label for="team_opt${i}">${fqFractionDisplay(q,opt)}</label></div>`).join('');
            break;
        case 'true_false':
            optionsHTML = `<div><input type="radio" id="team_opt_true" name="team_answer" value="true" class="mr-2 accent-cyan-600" required><label for="team_opt_true">ใช่ / ถูก</label></div><div><input type="radio" id="team_opt_false" name="team_answer" value="false" class="mr-2 accent-cyan-600" required><label for="team_opt_false">ไม่ใช่ / ผิด</label></div>`;
            break;
        case 'short_answer': case 'fill_in_no_choices':
            optionsHTML = mkmMathField(`<textarea name="team_answer" class="w-full p-2 border border-gray-300 rounded-lg" rows="3" required placeholder="พิมพ์คำตอบของกลุ่ม..."></textarea>`,false,true);
            break;
        case 'matching_item':
            optionsHTML = fqFractionRadioChoices(q,"team_answer") ?? `<select name="team_answer" class="w-full p-2 border border-gray-300 rounded-lg" required><option value="">-- เลือกคำตอบที่คู่กัน --</option>${q.allResponses.map(resp => `<option value="${resp}">${resp}</option>`).join('')}</select>`;
            break;
        default:
            optionsHTML = '<p class="text-red-500">ไม่รู้จักประเภทของคำถามนี้</p>';
            break;
    }

    studentQuizArea.innerHTML = `
        <div class="p-4 fade-in">
            <p class="text-sm text-gray-500 text-center">ข้อที่ ${localQuestionIndex + 1} / ${currentQuizData.questions.length}</p>
            <p class="text-2xl font-bold text-center text-cyan-700 my-2">กลุ่ม: ${localTeamPlayers.join(', ')}</p>
            <div class="my-4 p-4 border rounded-lg bg-gray-50">
                <div class="font-semibold mb-3">
                    <p>${localQuestionIndex + 1}. ${questionTextHTML}</p>
                    ${q.imageCode ? `<div class="my-4 flex justify-center">${q.imageCode}</div>` : ''}
                </div>
                <div class="space-y-2 text-lg">${optionsHTML}</div>
            </div>
            <button id="submit-group-answer-btn" class="w-full bg-cyan-600 text-white py-3 px-4 rounded-lg font-semibold hover:bg-cyan-700">ส่งคำตอบ</button>
        </div>
    `;
    studentQuizArea.classList.remove('hidden');
    if (window.MathJax) MathJax.typesetPromise([studentQuizArea]);

    document.getElementById('submit-group-answer-btn').addEventListener('click', handleGroupAnswerSubmit);
}

const BADGES = {
            PERFECT_SCORE: { id: 'perfect_score', name: 'คะแนนเต็ม', description: 'ตอบถูกทุกข้อในแบบทดสอบนี้', icon: 'fa-crown text-yellow-500' },
            QUICK_THINKER: { id: 'quick_thinker', name: 'เซียนสมองไว', description: 'ทำแบบทดสอบเสร็จเร็วกว่าครึ่งของเวลาที่กำหนด', icon: 'fa-bolt text-blue-500' },
            ON_FIRE: { id: 'on_fire', name: 'ท็อปฟอร์ม', description: 'ตอบถูก 3 ข้อติดต่อกัน', icon: 'fa-fire text-orange-500' },
            FIRST_TRY_ACE: { id: 'first_try_ace', name: 'ผ่านฉลุย', description: 'ทำคะแนนเต็มในการทำครั้งแรก', icon: 'fa-rocket text-purple-500' },
            COMEBACK_KING: { id: 'comeback_king', name: 'ราชาคัมแบ็ก', description: 'สอบตกในครั้งแรก แต่กลับมาสอบผ่านได้', icon: 'fa-shield-alt text-gray-600' },
            SPECIALIST: { id: 'specialist', name: 'ผู้เชี่ยวชาญ', description: 'ได้คะแนนเต็มในทุกแบบทดสอบของโปรเจค', icon: 'fa-user-astronaut text-blue-700' },
            PERSEVERANCE: { id: 'perseverance', name: 'ผู้ไม่ยอมแพ้', description: 'ทำแบบทดสอบเดียวกันครบ 5 ครั้ง', icon: 'fa-dumbbell text-gray-700' }
        };

const firebaseConfig = {
  apiKey: "AIza" + "SyCQlVzy_LBImNp5TJNwRuepFzvxWm8AyZk",
  authDomain: "ai-quiz-app-aefee.firebaseapp.com",
  projectId: "ai-quiz-app-aefee",
  storageBucket: "ai-quiz-app-aefee.firebasestorage.app",
  messagingSenderId: "274192258111",
  appId: "1:274192258111:web:4120c9118229b5644dd48a",
  measurementId: "G-V90KRM0L63"
};

const appId = typeof __app_id !== 'undefined' ? __app_id : 'ai-quiz-generator-v3';

const adminView = document.getElementById('admin-view');

const studentView = document.getElementById('student-view');

const messageModal = document.getElementById('message-modal');

const modalMessage = document.getElementById('modal-message');

const confirmationModal = document.getElementById('confirmation-modal');

const userIdDisplay = document.getElementById('user-id-display');

const studentInitialView = document.getElementById('student-initial-view');

const studentNameSelectionView = document.getElementById('student-name-selection-view');

const studentQuizArea = document.getElementById('student-quiz-area');

const studentResultArea = document.getElementById('student-result-area');

const studentReadingArea = document.getElementById('student-reading-area');

const loadQuizBtn = document.getElementById('load-quiz-btn');

const startQuizBtn = document.getElementById('start-quiz-btn');

const studentJoinGameView = document.getElementById('student-join-game-view');

const liveGameView = document.getElementById('live-game-view');

async function getOrCreateRemedialProject() {
    const remedialProjectName = "คลังข้อสอบซ่อม (Remedial)";
    
    // ค้นหาว่ามีโปรเจกต์ชื่อนี้ไหม
    const projectsRef = collection(db, `artifacts/${appId}/public/data/projects`);
    const q = query(projectsRef, where("projectName", "==", remedialProjectName));
    const snapshot = await getDocs(q);

    if (!snapshot.empty) {
        return snapshot.docs[0].id; // เจอแล้ว ส่ง ID กลับไป
    } else {
        // ยังไม่มี สร้างใหม่เลย
        const newProjectRef = doc(collection(db, `artifacts/${appId}/public/data/projects`));
        await setDoc(newProjectRef, {
            projectName: remedialProjectName,
            students: [],
            settings: {
                resultsDisplay: 'show_results_only', // สอบซ่อมไม่ควรเห็นเฉลยละเอียดทันที
                shuffleSetting: 'none'
            },
            createdBy: 'system',
            createdAt: new Date().toISOString(),
            isRemedialProject: true
        });
        return newProjectRef.id; // ส่ง ID ใหม่กลับไป
    }
}

async function createRemedialQuizForStudent(originalQuizData, detailedAnswers, studentName) {
    console.log("🚀 Starting createRemedialQuizForStudent for:", studentName);

    // ==========================================
    // ส่วนที่ 1: คำนวณและเตรียมคำถาม
    // ==========================================
    
    // แยกข้อถูก/ข้อผิด
    const wrongAnswers = detailedAnswers.filter(a => !a.isCorrect);
    const correctAnswers = detailedAnswers.filter(a => a.isCorrect);
    const wrongCount = wrongAnswers.length;
    const totalAvailable = originalQuizData.questions.length;

    // ถ้าไม่มีข้อผิดเลย (ได้เต็ม) ไม่ต้องสร้าง
    if (wrongCount === 0) {
        console.log("Student passed perfectly. No remedial needed.");
        return null;
    }

    // อ่านค่าการตั้งค่า Logic
    const logic = originalQuizData.settings?.remedialLogic || 'round_2'; 
    let targetTotal = wrongCount;

    // คำนวณจำนวนข้อตามสูตร
    switch (logic) {
        case 'round_5': targetTotal = Math.ceil(wrongCount / 5) * 5; break;
        case 'round_3': targetTotal = Math.ceil(wrongCount / 3) * 3; break;
        case 'round_2': targetTotal = Math.ceil(wrongCount / 2) * 2; break;
        case 'exact': default: targetTotal = wrongCount; break;
    }

    // ห้ามเกินจำนวนข้อที่มี
    const finalCount = Math.min(targetTotal, totalAvailable);

    // Helper ค้นหาโจทย์
    const findFullQuestion = (answerItem) => {
        if (answerItem.originalIndex !== undefined && originalQuizData.questions[answerItem.originalIndex]) {
            const q = originalQuizData.questions[answerItem.originalIndex];
            const qText = q.stem || q.questionText;
            if (qText === answerItem.originalQuestionText) return q;
        }
        return originalQuizData.questions.find(q => (q.stem || q.questionText) === answerItem.originalQuestionText);
    };

    // 1. ใส่ข้อที่ "ผิด" ลงไปก่อน
    let remedialQuestions = wrongAnswers.map(item => findFullQuestion(item)).filter(q => q);

    // 2. สุ่มข้อที่ "ถูก" มาเติม
    const needed = finalCount - remedialQuestions.length;
    if (needed > 0 && correctAnswers.length > 0) {
        const shuffledCorrect = correctAnswers.sort(() => 0.5 - Math.random());
        const fillers = shuffledCorrect.slice(0, needed)
            .map(item => findFullQuestion(item))
            .filter(q => q); 
        remedialQuestions = remedialQuestions.concat(fillers);
    }

    // สลับลำดับข้อ
    remedialQuestions.sort(() => 0.5 - Math.random());

    // ==========================================
    // ส่วนที่ 2: จัดการฐานข้อมูล (Big Cleaning Edition)
    // ==========================================

    const remedialProjectId = await getOrCreateRemedialProject();
    if (!remedialProjectId) return; 

    const originalId = originalQuizData.id;
    const masterId = `${originalId}_Master`; 

    try {
        const masterRef = doc(db, `artifacts/${appId}/public/data/quizzes`, masterId);
        const quizzesRef = collection(db, `artifacts/${appId}/public/data/quizzes`);
        
        // ค้นหาไฟล์เก่า
        const q = query(
            quizzesRef, 
            where("remedialMasterId", "==", masterId),
            where("remedialFor", "==", studentName)
        );
        const snapshot = await getDocs(q);

        let repairId;
        let isExisting = false;
        
        if (!snapshot.empty) {
            // เจอไฟล์เก่า -> ใช้ ID เดิม
            repairId = snapshot.docs[0].id;
            isExisting = true;
        } else {
            // ไม่เจอไฟล์เก่า -> สร้าง ID ใหม่
            repairId = await runTransaction(db, async (transaction) => {
                const masterSnap = await transaction.get(masterRef);
                let nextCount = 1;
                
                if (!masterSnap.exists()) { 
                    transaction.set(masterRef, { 
                        topic: `[ซ่อม] ${originalQuizData.topic}`,
                        projectId: remedialProjectId,
                        isRemedialMaster: true,
                        originalQuizId: originalId,
                        createdAt: new Date().toISOString(),
                        questions: [], 
                        studentCount: 1,
                        status: 'active'
                    });
                } else {
                    const currentCount = masterSnap.data().studentCount || 0;
                    nextCount = currentCount + 1;
                    transaction.update(masterRef, { studentCount: nextCount });
                }
                
                const suffix = String(nextCount).padStart(2, '0');
                return `${originalId}${suffix}`;
            });
        }

        // =========================================================
        // 🔥 BIG CLEANING: ล้างประวัติการสอบ (Submissions) ทิ้งเสมอ 🔥
        // ไม่ว่าจะเป็นไฟล์เก่า หรือไฟล์ใหม่(ที่อาจเป็น ID ซ้ำจากขยะ)
        // =========================================================
        console.log(`🧹 Cleaning up submissions for ID: ${repairId}`);
        const submissionColRef = collection(db, `artifacts/${appId}/public/data/quizzes/${repairId}/submissions`);
        const submissionSnap = await getDocs(submissionColRef);
        
        const batch = writeBatch(db);

        // 1. สั่งลบ Submission ทุกอันที่ค้างอยู่
        submissionSnap.forEach((subDoc) => {
            batch.delete(subDoc.ref);
        });

        // 2. เตรียมข้อมูล Quiz ใหม่
        const quizDocRef = doc(db, `artifacts/${appId}/public/data/quizzes`, repairId);
        
        // ข้อมูลที่จะอัปเดต/สร้าง
        const quizData = {
            id: repairId,
            projectId: remedialProjectId,
            topic: `สอบซ่อม: ${originalQuizData.topic} (${studentName})`,
            questions: remedialQuestions,
            isRemedial: true,
            isRemedialChild: true,       
            remedialMasterId: masterId,  
            remedialFor: studentName,    
            createdAt: new Date().toISOString(), // อัปเดตเวลาสร้างใหม่เสมอ
            settings: {
                ...originalQuizData.settings,
                shuffle: 'questions_only',
                resultsDisplay: 'show_results_only',
                passingScore: remedialQuestions.length,
                isAdaptive: false
            }
        };

        // 3. สั่งเขียนข้อมูล Quiz (ใช้ set เพื่อทับให้เกลี้ยง หรือสร้างใหม่)
        batch.set(quizDocRef, quizData);

        // 4. บันทึกทุกอย่างพร้อมกัน
        await batch.commit();

        console.log(`✅ Remedial Quiz Created/Updated: ${repairId} with ${remedialQuestions.length} questions.`);
        return repairId;

    } catch (error) {
        console.error("Error creating/updating remedial quiz:", error);
        showMessage("เกิดข้อผิดพลาดในการสร้างข้อสอบซ่อม: " + error.message);
        return null;
    }
}

function displaySubmissionSuccess(rank) {
    studentQuizArea.classList.add('hidden');
    studentResultArea.classList.remove('hidden');

    // ถ้าไม่มีการส่ง rank มา ให้แสดงเป็น "-"
    const rankText = rank ? `ลำดับที่ <span class="text-4xl font-bold text-blue-600">${rank}</span>` : 'เรียบร้อยแล้ว';

    const html = `
        <div class="text-center p-8 bg-white border border-gray-200 rounded-xl shadow-xl max-w-2xl mx-auto mt-10">
            <div class="mb-6">
                <div class="mx-auto flex items-center justify-center h-24 w-24 rounded-full bg-green-100">
                    <i class="fas fa-check text-5xl text-green-600"></i>
                </div>
            </div>
            
            <h2 class="text-3xl font-bold text-gray-800 mb-2">ส่งแบบทดสอบเรียบร้อย</h2>
            <p class="text-gray-500 mb-8 text-lg">ระบบได้บันทึกคำตอบของคุณแล้ว</p>
            
            <div class="bg-blue-50 p-6 rounded-lg border border-blue-100 mb-8 max-w-sm mx-auto">
                <p class="text-blue-800 font-medium mb-2">คุณส่งแบบทดสอบเป็น</p>
                <div class="text-blue-900 mb-2">${rankText}</div>
                <div class="text-sm text-blue-600 mt-2 border-t border-blue-200 pt-2">
                    <i class="fas fa-bullhorn mr-1"></i> กรุณารอประกาศผลสอบจากครูผู้สอน
                </div>
            </div>

            <button id="back-to-home-success" class="w-full bg-gray-800 hover:bg-gray-900 text-white font-bold py-3 px-6 rounded-lg transition-transform hover:scale-105 shadow-md">
                <i class="fas fa-home mr-2"></i> กลับหน้าหลัก
            </button>
        </div>
    `;

    studentResultArea.innerHTML = html;

    document.getElementById('back-to-home-success').addEventListener('click', () => {
         showView('student');
         document.getElementById('quiz-id-input').value = ''; 
    });
}

function handleRemedialResultDisplay(score, total) {
    studentQuizArea.classList.add('hidden');
    studentResultArea.classList.remove('hidden');

    const percentage = Math.round((score / total) * 100);
    let message = "";
    let icon = "";
    let colorClass = "";
    let btnText = "ลองใหม่อีกครั้ง";
    let isPass = false;

    if (percentage === 100) {
        isPass = true;
        message = "🎉 ยินดีด้วย! ภารกิจสำเร็จ คุณผ่านการทดสอบแล้ว";
        icon = "fa-trophy text-yellow-500";
        colorClass = "bg-green-100 border-green-300 text-green-900";
        btnText = "กลับหน้าหลัก";
    } else {
        message = "❌ ยังไม่ผ่าน! คุณต้องได้คะแนนเต็ม 100% เท่านั้น";
        icon = "fa-times-circle text-red-500";
        colorClass = "bg-red-50 border-red-200 text-red-900";
    }

    const html = `
        <div class="text-center p-8 ${colorClass} border-4 rounded-xl shadow-xl max-w-2xl mx-auto">
            <i class="fas ${icon} text-7xl mb-6"></i>
            <h2 class="text-4xl font-extrabold mb-4">${percentage}%</h2>
            <h3 class="text-2xl font-bold mb-6 px-4">${message}</h3>
            
            <button id="remedial-action-btn" class="w-full ${isPass ? 'bg-green-600 hover:bg-green-700' : 'bg-gray-800 hover:bg-gray-900'} text-white font-bold py-3 px-8 rounded-lg text-xl transition-all shadow-md">
                ${isPass ? '<i class="fas fa-home mr-2"></i>' : '<i class="fas fa-redo mr-2"></i>'} ${btnText}
            </button>
        </div>
    `;

    studentResultArea.innerHTML = html;

    document.getElementById('remedial-action-btn').addEventListener('click', () => {
        if (isPass) {
            showView('student');
        } else {
            // ============================================================
            // 🔥 แก้ไขตรงนี้: สั่งปิดหน้าผลลัพธ์เก่า ก่อนโหลดข้อสอบใหม่ 🔥
            // ============================================================
            studentResultArea.classList.add('hidden');  // ซ่อนหน้าผลลัพธ์
            studentQuizArea.classList.remove('hidden'); // เปิดหน้าข้อสอบ (เผื่อไว้)

            // โหลดข้อสอบเดิมมาทำใหม่
            displayQuizForStudent(currentQuizData);
        }
    });
}

function displayRemedialStartScreen(studentName, topic) {
            // ซ่อนหน้ากรอกรหัส แสดงหน้าเตรียมตัว
            studentInitialView.classList.add('hidden');
            studentNameSelectionView.classList.remove('hidden');

            // ซ่อน Dropdown และ Label เดิม
            const selectEl = document.getElementById('student-name-select');
            const labelEl = document.querySelector('label[for="student-name-select"]');
            if(selectEl) selectEl.style.display = 'none';
            if(labelEl) labelEl.style.display = 'none';

            // เปลี่ยนหัวข้อให้รู้ว่าเป็นสอบซ่อม
            const topicEl = document.getElementById('student-quiz-topic');
            topicEl.innerHTML = `
                <span class="text-gray-500 text-sm block mb-1">สอบซ่อมรายบุคคล</span>
                ${topic}
            `;

            // สร้าง Element แสดงชื่อตัวใหญ่ๆ (ถ้ายังไม่มี)
            let nameDisplay = document.getElementById('remedial-name-display');
            if (!nameDisplay) {
                nameDisplay = document.createElement('div');
                nameDisplay.id = 'remedial-name-display';
                // แทรกไว้ก่อนปุ่มเริ่ม
                document.getElementById('start-quiz-btn').before(nameDisplay);
            }
            
            // จัด Style การแสดงชื่อ
            nameDisplay.className = "text-center p-6 bg-indigo-50 rounded-xl border-2 border-indigo-100 my-6";
            nameDisplay.innerHTML = `
                <i class="fas fa-user-circle text-4xl text-indigo-400 mb-2"></i>
                <p class="text-gray-600 text-sm">ผู้เข้าสอบ</p>
                <h3 class="text-2xl font-bold text-indigo-800">${studentName}</h3>
                <div class="mt-4 bg-yellow-100 text-yellow-800 text-sm py-2 px-4 rounded-full inline-block">
                    <i class="fas fa-flag"></i> เป้าหมาย: ต้องได้คะแนนเต็ม 100%
                </div>
            `;

            // เปิดปุ่มให้กดเริ่มได้เลย
            startQuizBtn.disabled = false;
        }

async function initialize(){try{const app=initializeApp(firebaseConfig);db=getFirestore(app);auth=getAuth(app);setupAuthListener();setupEventListeners();showView('student');resumeActiveGameSession();}catch(error){console.error('Firebase initialization failed:',error);showMessage('ไม่สามารถเชื่อมต่อกับฐานข้อมูลได้');}}

function thaiDigitsToArabic(value) {
    const map = { '๐':'0','๑':'1','๒':'2','๓':'3','๔':'4','๕':'5','๖':'6','๗':'7','๘':'8','๙':'9' };
    return String(value ?? '').replace(/[๐-๙]/g, d => map[d] || d);
}

function parseNumericAnswer(value) {
    if (value === null || value === undefined) return null;
    let s = thaiDigitsToArabic(value)
        .replace(/[−–—]/g, '-')
        .replace(/\$/g, '')
        .replace(/\\,/g, '')
        .trim();
    if (!s) return null;

    // LaTeX fraction -> a/b (รองรับจำนวนเต็ม/ทศนิยมและเครื่องหมายลบ)
    s = s.replace(/\\frac\s*\{\s*(-?\d+(?:\.\d+)?)\s*\}\s*\{\s*(-?\d+(?:\.\d+)?)\s*\}/g, '$1/$2');
    // ถ้ามีรูป x = 5 ให้พิจารณาด้านขวา
    if (s.includes('=')) {
        const parts = s.split('=');
        const rhs = parts[parts.length - 1].trim();
        if (rhs) s = rhs;
    }

    // ลบ comma หลักพัน หรือใช้ comma เป็นจุดทศนิยมเมื่อไม่ใช่รูปหลักพัน
    if (/^-?\d{1,3}(,\d{3})+(?:\.\d+)?(?:\s*[A-Za-zก-๙]+)?$/.test(s)) {
        s = s.replace(/,/g, '');
    } else if (/^-?\d+,\d+(?:\s*[A-Za-zก-๙]+)?$/.test(s)) {
        s = s.replace(',', '.');
    }

    // เปอร์เซ็นต์
    const percent = s.match(/^\s*(-?\d+(?:\.\d+)?)\s*%\s*$/);
    if (percent) return Number(percent[1]) / 100;

    // จำนวนคละ เช่น 3 1/2 หรือ -3 1/2
    const mixed = s.match(/^\s*(-?\d+)\s+(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)\s*(?:[A-Za-zก-๙].*)?$/);
    if (mixed) {
        const whole = Number(mixed[1]), num = Number(mixed[2]), den = Number(mixed[3]);
        if (!Number.isFinite(whole) || !Number.isFinite(num) || !Number.isFinite(den) || den === 0) return null;
        return whole < 0 ? whole - (num / den) : whole + (num / den);
    }

    // เศษส่วน เช่น 1/2 พร้อมหน่วยต่อท้ายได้
    const frac = s.match(/^\s*(-?\d+(?:\.\d+)?)\s*\/\s*(-?\d+(?:\.\d+)?)\s*(?:[A-Za-zก-๙].*)?$/);
    if (frac) {
        const num = Number(frac[1]), den = Number(frac[2]);
        if (!Number.isFinite(num) || !Number.isFinite(den) || den === 0) return null;
        return num / den;
    }

    // ตัวเลขเดี่ยว อนุญาตหน่วยข้อความต่อท้าย แต่ไม่อนุญาตตัวเลขหลายก้อนมารวมกัน
    const plain = s.match(/^\s*(-?\d+(?:\.\d+)?)\s*(?:[A-Za-zก-๙°²³].*)?$/);
    if (plain) {
        const n = Number(plain[1]);
        return Number.isFinite(n) ? n : null;
    }
    return null;
}

function compareNumericalAnswers(userAnswer, idealAnswer) {
    const userNum = parseNumericAnswer(userAnswer);
    const idealNum = parseNumericAnswer(idealAnswer);
    if (userNum === null || idealNum === null) return false;
    const scale = Math.max(1, Math.abs(userNum), Math.abs(idealNum));
    return Math.abs(userNum - idealNum) <= 1e-6 * scale;
}

async function gradeShortAnswer(userAnswer, questionData) {
    const idealAnswer = questionData?.idealAnswer;
    if(questionData?.onetComplex) return onetComplexCorrect(userAnswer,questionData);
    if(questionData?.formulaAnswer && fqEq(fqPlain(idealAnswer))===fqEq(questionData.formulaAnswer.answer)){await mkm28LoadFormula();return fqGrade(questionData,userAnswer);}
    if (questionData?.onetNumeric) {
        const clean = v => thaiDigitsToArabic(String(v ?? '')).trim();
        const a = clean(userAnswer), b = clean(idealAnswer);
        return /^\d+$/.test(a) && /^\d+$/.test(b) && a.replace(/^0+(?=\d)/, '') === b.replace(/^0+(?=\d)/, '');
    }
    if (idealAnswer === null || idealAnswer === undefined || !String(idealAnswer).trim()) return false;
    if (userAnswer === null || userAnswer === undefined) return false;

    const normalizeText = value => thaiDigitsToArabic(value)
        .replace(/\$/g, '')
        .replace(/[−–—]/g, '-')
        .replace(/\s+/g, ' ')
        .trim()
        .toLowerCase();

    const cleanUserStr = normalizeText(userAnswer);
    const cleanIdealStr = normalizeText(idealAnswer);
    if (!cleanUserStr) return false;

    if (cleanUserStr === cleanIdealStr) return true;
    if (compareNumericalAnswers(cleanUserStr, cleanIdealStr)) return true;

    // รองรับเฉลยทางเลือกที่ผู้สอนกำหนดด้วย | หรือ ; โดยไม่เดาคำตอบเพิ่มเอง
    const alternatives = String(idealAnswer).split(/\s*(?:\||;)\s*/).map(x => normalizeText(x)).filter(Boolean);
    if (alternatives.length > 1) {
        for (const alt of alternatives) {
            if (cleanUserStr === alt || compareNumericalAnswers(cleanUserStr, alt)) return true;
        }
    }

    return false;
}

function setupAuthListener(){onAuthStateChanged(auth,async user=>{if(user){userId=user.uid;userIdDisplay.textContent=userId;mkm25ConnectTheme(user.uid);}else{window.MKMTheme?.disconnectCloud?.();await authenticateUser();}});}

function mkm25ConnectTheme(uid) {
    if (!window.MKMTheme?.connectCloud) return;
    try {
        const ref = doc(db, `artifacts/${appId}/public/data/appSettings/theme`);
        window.MKMTheme.connectCloud({
            subscribe: (receive, fail) => onSnapshot(ref, {includeMetadataChanges:true}, snap => {
                const payload={exists:snap.exists(), data:snap.exists()?snap.data():null, fromCache:snap.metadata.fromCache, hasPendingWrites:snap.metadata.hasPendingWrites};
                mkm29KahootReceive(payload);receive(payload);
            }, fail),
            save: () => Promise.reject(new Error('อ่านธีมได้อย่างเดียว'))
        });
    } catch (error) {
        console.warn('Theme connection setup failed:',error);
    }
}

async function handleShowStudentRankings() {
    // Insert table headers for student leaderboard views
    const quizTableHead = document.querySelector('#student-quiz-leaderboard-content thead');
    if (quizTableHead) {
      quizTableHead.innerHTML = `
        <tr>
          <th class="py-2 px-3 text-center w-16">อันดับ</th>
          <th class="py-2 px-3 text-left">ชื่อผู้ทำ</th>
          <th class="py-2 px-3 text-center">คะแนน</th>
          <th class="py-2 px-3 text-center">สถานะ (ผ่าน/ไม่ผ่าน)</th>
          <th class="py-2 px-3 text-center">คะแนน Points</th>
          <th class="py-2 px-3 text-left">ไอคอนรางวัล</th>
        </tr>
      `;
    }
    const projectTableHead = document.querySelector('#student-project-leaderboard-content thead');
    if (projectTableHead) {
      projectTableHead.innerHTML = `
        <tr>
          <th class="py-2 px-3 text-center w-16">อันดับ</th>
          <th class="py-2 px-3 text-left">ชื่อผู้เล่น</th>
          <th class="py-2 px-3 text-center">คะแนนรวม (Points)</th>
          <th class="py-2 px-3 text-left">ไอคอนรางวัลที่ได้รับ</th>
        </tr>
      `;
    }
    
            const modal = document.getElementById('student-rankings-modal');
            modal.classList.remove('hidden');

            // Setup close button
            document.getElementById('close-student-rankings-btn').onclick = () => modal.classList.add('hidden');

            // Setup tabs
            const quizTab = document.getElementById('student-quiz-leaderboard-tab');
            const projectTab = document.getElementById('student-project-leaderboard-tab');
            const quizContent = document.getElementById('student-quiz-leaderboard-content');
            const projectContent = document.getElementById('student-project-leaderboard-content');

            quizTab.onclick = () => {
                quizTab.classList.add('active');
                projectTab.classList.remove('active');
                quizContent.classList.remove('hidden');
                projectContent.classList.add('hidden');
            };
            projectTab.onclick = () => {
                projectTab.classList.add('active');
                quizTab.classList.remove('active');
                projectContent.classList.remove('hidden');
                quizContent.classList.add('hidden');
            };

            // Fetch and render data
            try {
                // 1. Fetch data for THIS quiz leaderboard
                const submissionsRef = collection(db, `artifacts/${appId}/public/data/quizzes/${currentQuizData.id}/submissions`);
                const submissionsSnapshot = await getDocs(submissionsRef);
                const submissions = submissionsSnapshot.docs.map(doc => doc.data());
                renderQuizLeaderboard(submissions, currentQuizData, 'student-quiz-leaderboard-table-body');

                // 2. Fetch data for the OVERALL project leaderboard
                const profilesRef = collection(db, `artifacts/${appId}/public/data/projects/${currentQuizData.projectId}/studentProfiles`);
                const profilesSnapshot = await getDocs(profilesRef);
                const profiles = profilesSnapshot.docs.map(doc => doc.data());
                renderLeaderboard(profiles, 'student-project-leaderboard-table-body');

            } catch (error) {
                console.error("Error fetching student rankings:", error);
                showMessage("ไม่สามารถโหลดข้อมูลอันดับได้");
            }
        }

function displayHalfMarkResult(score, totalQuestions) {
    const isAboveHalf = score >= totalQuestions / 2;
    const bgColor = isAboveHalf ? 'bg-green-100' : 'bg-red-100';
    const icon = isAboveHalf ? '<i class="fas fa-check-circle text-5xl text-green-500 mb-4"></i>' : '<i class="fas fa-times-circle text-5xl text-red-500 mb-4"></i>';
    const titleColor = isAboveHalf ? 'text-green-800' : 'text-red-800';
    const titleText = isAboveHalf ? 'ทำคะแนนได้เกินครึ่ง' : 'คะแนนยังไม่ถึงครึ่ง';
    const message = isAboveHalf ? 'ยอดเยี่ยม!' : 'สู้ๆ ลองอีกครั้งนะ';

    let resultHTML = `
        <div class="text-center p-8 ${bgColor} rounded-lg">
            ${icon}
            <h3 class="text-4xl font-bold ${titleColor} mb-2">${titleText}</h3>
            <p class="text-gray-700">${message}</p>
        </div>
    `;
    studentResultArea.innerHTML = resultHTML;
    studentResultArea.classList.remove('hidden');
    studentQuizArea.classList.add('hidden');
    
    setupResultScreenBackButton({ showRankings: false, showImproveButton: !isAboveHalf });
}

function displayPerfectScoreResult(score, totalQuestions) {
    const isPerfect = score === totalQuestions;
    const bgColor = isPerfect ? 'bg-yellow-100' : 'bg-blue-100';
    const icon = isPerfect ? '<i class="fas fa-crown text-5xl text-yellow-500 mb-4"></i>' : '<i class="fas fa-award text-5xl text-blue-500 mb-4"></i>';
    const titleColor = isPerfect ? 'text-yellow-800' : 'text-blue-800';
    const titleText = isPerfect ? 'คะแนนเต็ม!' : 'ยังไม่เต็มนะ';
    const message = isPerfect ? `สุดยอด! ตอบถูกทุกข้อ` : `เก่งมาก! พยายามอีกนิดเพื่อคะแนนเต็ม`;

    let resultHTML = `
        <div class="text-center p-8 ${bgColor} rounded-lg">
            ${icon}
            <h3 class="text-4xl font-bold ${titleColor} mb-2">${titleText}</h3>
            <p class="text-gray-700">${message}</p>
        </div>
    `;
    studentResultArea.innerHTML = resultHTML;
    studentResultArea.classList.remove('hidden');
    studentQuizArea.classList.add('hidden');
    
    setupResultScreenBackButton({ showRankings: false, score, totalQuestions });
}

async function authenticateUser() {
            try {
                if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
                    await signInWithCustomToken(auth, __initial_auth_token);
                } else {
                    await signInAnonymously(auth);
                }
            } catch (error) {
                console.error("Authentication failed:", error);
                showMessage("การยืนยันตัวตนล้มเหลว");
            }
        }

function showView(view){if(view!=='live-game'){mkm27StopGameObserver();if(!liveGameView.classList.contains('hidden')){srClear();unsubscribeLiveGameListener?.();unsubscribeLiveGameListener=null;unsubscribePlayersCollectionListener?.();unsubscribePlayersCollectionListener=null;unsubscribePlayerDocListener?.();unsubscribePlayerDocListener=null;mkm29Module?.closeDialog();}}window.MKMTheme?.setView(view,'student');for(const v of [studentView,liveGameView,studentInitialView,studentJoinGameView,studentNameSelectionView,studentQuizArea,studentResultArea,studentReadingArea])v?.classList.add('hidden');const team=document.getElementById('student-team-selection-view');team?.classList.add('hidden');if(view==='live-game')liveGameView.classList.remove('hidden');else{studentView.classList.remove('hidden');if(view==='student-team-join')team?.classList.remove('hidden');else studentInitialView.classList.remove('hidden');}}

function showJoinGameView() { srPinPad('live'); }

function setupEventListeners(){
const allInBtn = document.getElementById('wager-all-in-btn');
if (allInBtn) {
        allInBtn.addEventListener('click', () => {
            const slider = document.getElementById('wager-slider');
            const display = document.getElementById('wager-amount-display');
            
            if (slider) {
                // 1. ตั้งค่า Slider ให้สุดแม็กซ์
                slider.value = slider.max;
                
                // 2. อัปเดตตัวเลขที่แสดง
                if (display) {
                    display.textContent = slider.value;
                    // เอฟเฟกต์ตัวเลขเด้งเล็กน้อย
                    display.classList.remove('scale-125'); // รีเซ็ต class
                    void display.offsetWidth; // trigger reflow
                    display.classList.add('transform', 'transition-transform', 'scale-125', 'text-red-600');
                    setTimeout(() => display.classList.remove('scale-125', 'text-red-600'), 200);
                }
            }
        });
    }
document.getElementById('cancel-wager-btn').addEventListener('click', () => {
    document.getElementById('wager-modal').classList.add('hidden');
});
document.getElementById('confirm-wager-btn').addEventListener('click', () => {
    const wagerModal = document.getElementById('wager-modal');
    const hiddenInput = document.getElementById('selected-answer-index-hidden-wager');
    const wagerAmount = Number(document.getElementById('wager-slider').value);
    if(hiddenInput.dataset.roomId&&hiddenInput.dataset.roomId!==currentLiveGameId){wagerModal.classList.add('hidden');showMessage('ห้องเกมเปลี่ยนแล้ว');return;}
    if(!Number.isFinite(wagerAmount)||wagerAmount<=0){showMessage('เลือกจำนวน P มากกว่า 0');return;}

    // ดึงข้อมูลที่เก็บไว้
    const answerValue = hiddenInput.dataset.answerValue;
    const question = JSON.parse(hiddenInput.dataset.question);
    const gameData = JSON.parse(hiddenInput.dataset.gameData);
    const playerName = hiddenInput.dataset.playerName;

    wagerModal.classList.add('hidden'); // ซ่อน Modal

    // ส่งคำตอบ + จำนวนเงินที่เดิมพัน
    handleSyncAnswerSubmit(answerValue, question, gameData, playerName, false, wagerAmount);
});
const cancelConfidenceBtn = document.getElementById('cancel-confidence-btn');
const confidenceModalForCancel = document.getElementById('confidence-modal');
if (cancelConfidenceBtn && confidenceModalForCancel) {
    cancelConfidenceBtn.addEventListener('click', () => {
        confidenceModalForCancel.classList.add('hidden');
        confidenceModalForCancel.dataset.currentMode = ''; // เคลียร์สถานะ
    });
}
const overlay = document.getElementById('dim-overlay');
if (overlay) {
        // ใช้ mousedown และ touchstart เพื่อจับ Event ให้เร็วที่สุดก่อนที่มันจะทะลุ
        overlay.addEventListener('mousedown', wakeUpScreen);
        overlay.addEventListener('touchstart', wakeUpScreen);
    }
const confidenceModal = document.getElementById('confidence-modal');
const handleConfidenceChoice = async (isConfident) => {
    const modal = document.getElementById('confidence-modal');
    const mode = modal.dataset.currentMode; // อ่านโหมดปัจจุบัน
    const hiddenInput = document.getElementById('selected-answer-index-hidden');
    
    modal.classList.add('hidden'); // ซ่อน Modal ก่อน

    if (mode === 'timed') {
        // === Logic สำหรับโหมดจับเวลารายข้อ ===
        const answerValue = hiddenInput.value;
        const answerData = {
            answer: answerValue,
            wasConfident: isConfident
        };
        // เรียกใช้ฟังก์ชันสำหรับไปข้อต่อไป
        proceedToNextQuestion(answerData);

    } else if (mode === 'sync') {
        // === Logic สำหรับ Sync Mode (โค้ดเดิมที่แก้ไขไปครั้งก่อน) ===
        const answerValue = hiddenInput.dataset.answerValue;
        const question = JSON.parse(hiddenInput.dataset.question);
        const gameData = JSON.parse(hiddenInput.dataset.gameData);
        const playerName = hiddenInput.dataset.playerName;

        // เรียกใช้ฟังก์ชันสำหรับส่งคำตอบใน Sync Mode
        handleSyncAnswerSubmit(answerValue, question, gameData, playerName, isConfident);
    }
    
    // เคลียร์ค่าโหมดหลังจากทำงานเสร็จ
    modal.dataset.currentMode = ''; 
};
document.getElementById('confirm-confident').addEventListener('click', () => handleConfidenceChoice(true));
document.getElementById('confirm-not-confident').addEventListener('click', () => handleConfidenceChoice(false));
document.getElementById('join-group-activity-btn').addEventListener('click', handleJoinGroupActivity);
liveGameView.addEventListener('click', (e) => {
    const barItem = e.target.closest('.summary-bar-item');

    // ซ่อน Tooltip อื่นๆ ทั้งหมดก่อน
    document.querySelectorAll('.live-summary-tooltip.visible').forEach(visibleTooltip => {
        // ถ้า tooltip ที่แสดงอยู่ไม่ใช่เป้าหมายของ bar ที่เพิ่งคลิก ให้ซ่อนมันไป
        if (!barItem || visibleTooltip.id !== barItem.dataset.tooltipTarget) {
            visibleTooltip.classList.remove('visible');
        }
    });

    // ถ้าไม่ได้คลิกที่แท่งกราฟ ก็ไม่ต้องทำอะไรต่อ
    if (!barItem) {
        return;
    }

    // หา ID ของ tooltip เป้าหมายจาก data attribute
    const tooltipId = barItem.dataset.tooltipTarget;
    const tooltip = document.getElementById(tooltipId);

    if (tooltip) {
        // สลับการแสดงผลของ tooltip ที่ถูกคลิก
        tooltip.classList.toggle('visible');
    }
});
document.getElementById('modal-close-btn').addEventListener('click', () => {
    // 1. ซ่อนหน้าต่าง Pop-up (ทำงานเหมือนเดิม)
    messageModal.classList.add('hidden');

    // 2. ตรวจสอบว่ามี "คำสั่งพิเศษ" ที่ต้องทำต่อหรือไม่
    if (typeof modalConfirmAction === 'function') {
        modalConfirmAction(); // 3. ถ้ามี ให้เรียกใช้คำสั่งนั้น!
        modalConfirmAction = null; // 4. ล้างคำสั่งทิ้ง เพื่อไม่ให้ทำงานซ้ำในครั้งต่อไป
    }
});
document.getElementById('cancel-delete-btn').addEventListener('click', () => {
                confirmationModal.classList.add('hidden');
                if (typeof cancelAction === 'function') { // <-- เพิ่ม 2 บรรทัดนี้
                    cancelAction();
                }
                confirmAction = null;
                cancelAction = null; // <-- เพิ่มบรรทัดนี้
            });
document.getElementById('confirm-delete-btn').addEventListener('click', () => {
                if (confirmAction) {
                    confirmAction();
                }
                confirmationModal.classList.add('hidden');
                confirmAction = null;
                cancelAction = null; // <-- เพิ่มบรรทัดนี้
            });
loadQuizBtn.addEventListener('click', handleLoadQuiz);
startQuizBtn.addEventListener('click', async () => {
    // --- [จุดที่แก้ไข] ---
    // เช็คก่อนว่ามีชื่ออยู่แล้วหรือยัง (ถ้ามาจากโหมดสอบซ่อม จะมีชื่ออยู่แล้ว)
    // ถ้ายังไม่มี ค่อยไปดึงจาก Dropdown
    if (!currentStudentName) {
        const studentNameSelect = document.getElementById('student-name-select');
        currentStudentName = studentNameSelect.value;
    }
    // -------------------

    if (!currentStudentName) {
        showMessage("กรุณาเลือกชื่อของคุณ");
        return;
    }

    try {
        const quizId = currentQuizData.id;
        const submissionRef = doc(db, `artifacts/${appId}/public/data/quizzes/${quizId}/submissions`, currentStudentName);
        
        // 1. ตรวจสอบก่อนว่ามีข้อมูลการส่งเก่าอยู่แล้วหรือไม่
        const submissionSnap = await getDoc(submissionRef);

        if (!submissionSnap.exists()) {
            // 2. ถ้ายังไม่เคยส่งเลย ให้สร้างเอกสารใหม่พร้อม attempts: []
            await setDoc(submissionRef, {
                studentName: currentStudentName,
                startedAt: new Date().toISOString(),
                behaviorLog: [],
                attempts: []
            });
        } else {
            // 3. ถ้าเคยส่งแล้ว ให้อัปเดตแค่เวลาที่เริ่มล่าสุด โดยไม่ไปยุ่งกับ array 'attempts'
            await updateDoc(submissionRef, {
                startedAt: new Date().toISOString()
            });
        }

    } catch (error) {
        console.error("Failed to create/update submission record:", error);
        showMessage("เกิดข้อผิดพลาดในการเริ่มทำข้อสอบ กรุณาลองใหม่อีกครั้ง");
        return;
    }

    // เคลียร์ข้อความต้อนรับของโหมดซ่อม (ถ้ามี) เพื่อความเรียบร้อย
    const welcomeMsg = document.getElementById('remedial-name-display');
    if(welcomeMsg) welcomeMsg.remove();

    studentNameSelectionView.classList.add('hidden');
    quizStartTime = new Date();
    displayQuizForStudent(currentQuizData);
});
document.getElementById('join-live-game-btn').addEventListener('click', showJoinGameView);
document.getElementById('confirm-join-game-btn').addEventListener('click', handleJoinLiveGame);
document.getElementById('back-to-student-initial-btn').addEventListener('click', () => showView('student'));
document.getElementById('cancel-team-selection-btn').addEventListener('click', () => showView('student'));
document.getElementById('confirm-team-players-btn').addEventListener('click', confirmAndStartTeamQuiz);
document.body.addEventListener('click', function(event) {
    if (event.target.classList.contains('practice-topic-btn')) {
        const topic = unescape(event.target.dataset.topic);
        startSkillPractice(topic); // เรียกฟังก์ชันหลักที่จะสร้างในขั้นตอนที่ 2
    }
});
document.getElementById('close-pin-modal-btn')?.addEventListener('click', () => {
        document.getElementById('pin-entry-modal').classList.add('hidden');
    });
document.querySelectorAll('.pin-key').forEach(btn => {
        btn.addEventListener('click', () => {
            handlePinKeyPress(btn.dataset.val);
        });
    });
document.getElementById('pin-backspace-btn')?.addEventListener('click', () => {
        handlePinKeyPress('backspace');
    });
}

async function confirmAndJoinSyncGame() {

    // ล้างค่าในเครื่อง (Session) เพื่อความสะอาด
    lastSeenQuestionIndex = -1;
    sessionStorage.removeItem('pollUsedThisTurn');
    sessionStorage.removeItem('onSecondChance');
    Object.keys(sessionStorage).forEach(key => {
        if (key.startsWith('freeMarketEntryUsed_q') || key.startsWith('powerupUsed_q') || key.startsWith('hiddenOptions_q')) { 
            sessionStorage.removeItem(key);
        }
    });

    // ใช้รายชื่อจากตัวแปรที่เรียงลำดับไว้แล้ว
    const selectedPlayers = [...orderedPlayerSelection];

    if (selectedPlayers.length === 0) {
        showMessage("กรุณาเลือกผู้เล่นอย่างน้อย 1 คน");
        return;
    }

    localTeamPlayers = selectedPlayers; // ลำดับการเล่นจะตามนี้เลย
    localPlayerTurnIndex = 0;
    cachedPlayerData = {}; 

    try {
        const gameId=currentLiveGameId;
        const changes=syncAliasChanges(gameId,selectedPlayers);
        const players=selectedPlayers.map(name=>({name,playerRef:doc(db, `artifacts/${appId}/public/data/syncGames/${gameId}/players`,name)}));
        const timestamp=serverTimestamp();
        const applyPlayers=(writer,snapshots)=>{
          for(let i=0;i<players.length;i++){
            const {name,playerRef}=players[i],playerSnap=snapshots[i];
            const chosenAvatar=syncAvatarChosen(gameId,name);
            if (playerSnap.exists()) {
                writer.update(playerRef, { status: 'active', ...(chosenAvatar?{avatar:chosenAvatar}:playerSnap.data()?.avatar?{}:{avatar:syncAvatarDefault(name)}) });
            } else {
                const newPlayerData = {
                    name: name,
                    avatar: chosenAvatar||syncAvatarDefault(name),
                    score: 0,
                    totalPoints: 0,
                    pointsLastRound: 0,
                    powerups: {
                        fiftyFifty: 0, secondChance: 0, buyTime: 0, poll: 0,
                        wagerMultiplier: 0, forceConfident: 0, cutOne: 0, insurance: 0, strategyScan: 0, jinx: 0, revealOptions: 0
                    },
                    answered: false,
                    status: 'active',
                    answers: [],
                    joinedAt: timestamp,
                    isJinxed: false,
                    isForcedConfident: false,
                    timeBonusThisQuestion: 0
                };
                writer.set(playerRef, newPlayerData);
            }
          }
        };
        if(changes.size){
            const gameRef=doc(db,`artifacts/${appId}/public/data/syncGames`,gameId);
            await runTransaction(db,async tx=>{
                const room=await tx.get(gameRef);
                if(!room.exists())throw Error('ไม่พบห้องเกม');
                const aliases=syncAliasMerged(room.data(),changes);
                const snapshots=await Promise.all(players.map(p=>tx.get(p.playerRef)));
                tx.update(gameRef,{playerNicknames:aliases});
                applyPlayers(tx,snapshots);
            });
        }else{
            const batch=writeBatch(db);
            const snapshots=await Promise.all(players.map(p=>getDoc(p.playerRef)));
            applyPlayers(batch,snapshots);
            await batch.commit();
        }


        showView('live-game');
        document.getElementById('student-team-selection-view').classList.add('hidden');
        currentStudentName = selectedPlayers[0]; // คนแรกที่เลือกคือคนเล่นคนแรก
        
        listenForSyncGameUpdates(); 

        const gameState = {
            gameId: currentLiveGameId,
            mode: 'sync',
            players: localTeamPlayers,
            turnIndex: 0
        };
        sessionStorage.setItem('activeGameSession', JSON.stringify(gameState));
		
		//aaaa


    } catch (error) {
        console.error("Error joining sync game:", error);
        showMessage("เกิดข้อผิดพลาดในการเข้าร่วม: " + error.message);
    }
}

async function resumeActiveGameSession() {
    const savedSession = sessionStorage.getItem('activeGameSession');
    if (!savedSession) {
        return; // ไม่มีเกมที่ค้างอยู่
    }

    let gameState;try{gameState=JSON.parse(savedSession);}catch{sessionStorage.removeItem('activeGameSession');return;}if(gameState.role==='admin'){sessionStorage.removeItem('activeGameSession');return;}
    
    // ดึงค่าที่เป็นไปได้ทั้งหมดออกมา
    const { gameId, mode, role, players, turnIndex } = gameState;

    try {
        // --- [ 🚀 START: Logic ใหม่สำหรับ Admin ] ---
        if (mode === 'speedRace') { await srResume(gameState); return; }
        if (mode === 'sync' && players) {
            // (โค้ดเดิม) นี่คือ Player ที่กดรีเฟรชในโหมด Sync
            const gameRef = doc(db, `artifacts/${appId}/public/data/syncGames`, gameId);
            const gameSnap = await getDoc(gameRef);
            if (!gameSnap.exists() || gameSnap.data().status === 'podium' || gameSnap.data().status === 'finished') {
                sessionStorage.removeItem('activeGameSession'); return;
            }
            
            console.log(`กำลังกลับเข้าสู่เกม (Player) (ID: ${gameId})`);
            currentLiveGameId = gameId;
            currentStudentName = players[0];
            
            // ▼▼▼ [ START: นี่คือส่วนที่แก้ไข ] ▼▼▼
            localTeamPlayers = players; // <-- บรรทัดสำคัญที่ขาดไป!
            // ▲▲▲ [ END: สิ้นสุดส่วนที่แก้ไข ] ▲▲▲
            
            showView('live-game');
            listenForSyncGameUpdates();

        } else if ((mode === 'team' || mode === 'group') && players) {
            // (โค้ดเดิม) นี่คือ Player ที่กดรีเฟรชในโหมด Team/Group
            const gameRef = doc(db, `artifacts/${appId}/public/data/teamQuizzes`, gameId);
            const gameSnap = await getDoc(gameRef);
            if (!gameSnap.exists() || gameSnap.data().status === 'podium' || gameSnap.data().status === 'finished') {
                sessionStorage.removeItem('activeGameSession'); return;
            }
            
            console.log(`กำลังกลับเข้าสู่เกม ${mode} (Player) (ID: ${gameId})`);
            currentTeamQuizId = gameId;
            localTeamPlayers = players;
            
            localQuestionIndex = gameState.questionIndex || 0;
            localPlayerIndex = gameState.playerIndex || 0;
            
            const gameData = gameSnap.data();
            const quizRef = doc(db, `artifacts/${appId}/public/data/quizzes`, gameData.quizId);
            const quizSnap = await getDoc(quizRef);
            if(quizSnap.exists()) {
                 currentQuizData = getShuffledQuiz({ id: quizSnap.id, ...quizSnap.data() });
                 showView('student');
                 studentInitialView.classList.add('hidden');
                 
                 if (mode === 'group') {
                    renderGroupModeQuestion();
                 } else {
                    renderTeamQuizQuestion();
                 }
                 listenForTeamQuizUpdates();
            }
        }
    } catch (error) {
        console.error("Failed to resume game session:", error);
        sessionStorage.removeItem('activeGameSession');
    }
}

// V29.3: independent game-P wagers, never academic scores.
function mkm293WagerAllowed(g){
 return !!g&&!g.cardMode&&!g.bossMode&&!g.speedRace&&g.gameVariant!=='exam_strict'&&(g.isWagerEnabled??g.isBlackMarketEnabled)===true;
}
async function handleUsePowerup(playerName, itemId, question, gameData, playerData) {
    const qIndex = gameData.currentQuestionIndex;
    const flagName = `powerupUsed_q${qIndex}_p${playerName}`;
    const powerupUsed = sessionStorage.getItem(flagName);

    // 1. ตรวจสอบการกดซ้ำ
    if (powerupUsed && itemId !== 'buyTime' && itemId !== 'strategyScan') { 
        showMessage("คุณสามารถใช้ตัวช่วยได้เพียง 1 ครั้งต่อ 1 ข้อครับ");
        const btn = document.getElementById(`use-powerup-${itemId}`);
        if(btn) btn.disabled = false;
        return;
    }

    // กรณีพิเศษ: คูณเดิมพัน (ทำงานในเครื่อง)
    if (itemId === 'wagerMultiplier') {
        if(!mkm293WagerAllowed(gameData)||!(Number(playerData.totalPoints)>0)){showMessage('ยังไม่มี P หรือห้องนี้ไม่เปิดเดิมพัน');return;}
        sessionStorage.setItem(flagName, itemId);
        playSystemSound('powerup'); // [เพิ่ม] เสียงใช้ไอเทม
        renderStudentSyncQuestionView(gameData);
        return; 
    }

    const playerRef = doc(db, `artifacts/${appId}/public/data/syncGames/${currentLiveGameId}/players`, playerName);
    
    try {
        await runTransaction(db, async (transaction) => {
            const playerDoc = await transaction.get(playerRef);
            if (!playerDoc.exists()) throw "ไม่พบข้อมูลผู้เล่น";
            
            const currentPlayerData = playerDoc.data();
            const playerPowerups = currentPlayerData.powerups || {};
            const currentItemCount = playerPowerups[itemId] || 0;
            
            if (currentItemCount <= 0) {
                throw "คุณไม่มีไอเทมนี้ในคลัง (กรุณาลองรีเฟรชหน้าจอ)";
            }
            
            const updatePayload = {};
            updatePayload[`powerups.${itemId}`] = increment(-1); 

            // รีเซ็ต Streak เมื่อใช้ไอเทม (ยกเว้นเดิมพัน)
            if (itemId !== 'wagerMultiplier') {
                updatePayload['correctStreak'] = 0;
            }

            if (itemId === 'buyTime') {
                const baseDurationMs = (gameData.timerDuration || 240) * 1000;
                const timeBonusMs = baseDurationMs * 0.25;
                updatePayload[`timeBonusThisQuestion`] = increment(timeBonusMs);
            }
            
            transaction.update(playerRef, updatePayload);
        });

        if (itemId === 'poll') {
            sessionStorage.setItem('pollUsedThisTurn', 'true');
        }
        if (itemId !== 'buyTime' && itemId !== 'strategyScan') { 
            sessionStorage.setItem(flagName, itemId);
        }
        
        // [เพิ่ม] เล่นเสียงเมื่อใช้สำเร็จ
        playSystemSound('powerup');

        applyPowerupEffect(playerName, itemId, question, gameData, playerData);
        
        if (itemId === 'cutOne' || itemId === 'fiftyFifty' || itemId === 'insurance' || itemId === 'revealOptions') {
             renderStudentSyncQuestionView(gameData);
        }

        if (itemId !== 'wagerMultiplier' && playerData.correctStreak > 0) {
            showMessage(`คุณใช้ตัวช่วย "${itemId}"! Combo ถูกรีเซ็ตเป็น 0`);
        }

    } catch (error) {
        console.error("Powerup use failed:", error);
        showMessage(typeof error === 'string' ? error : "เกิดข้อผิดพลาดในการใช้ตัวช่วย");
        const btn = document.getElementById(`use-powerup-${itemId}`);
        if(btn) btn.disabled = false;
    }
}

async function applyPowerupEffect(playerName, itemId, question, gameData, playerData) {
    const q = question;
    const qIndex = gameData.currentQuestionIndex;
    
    // เราตัดส่วน getCachedOtherPlayers ทิ้งไปเลย เพราะไอเทมที่เหลืออยู่ไม่จำเป็นต้องใช้ข้อมูลเพื่อน
    // (ช่วยประหยัด Reads ได้ 100%)

    switch(itemId) {
        // --- 1. ปุ่มที่มีให้กดฟรีหน้าจอ (ต้องเก็บไว้) ---
        case 'wagerMultiplier': 
            showMessage("💰 โหมดเดิมพันทำงาน! เลือกคำตอบเพื่อเปิดหน้าต่างเดิมพัน"); 
            break;

        // --- 2. ไอเทมที่ซื้อจากตลาดมืด ---
        case 'secondChance': 
            showMessage("🔁 โอกาสครั้งที่สองทำงาน! หากตอบผิด คุณจะได้เลือกใหม่ทันที 1 ครั้ง"); 
            break; 

        case 'buyTime':
            // คำนวณเวลาที่เพิ่มให้ดู (แต่ Logic เพิ่มจริงอยู่ที่ handleUsePowerup แล้ว)
            const timeBonus = (gameData.timerDuration || 240) * 0.25;
            showMessage(`⏳ ซื้อเวลาสำเร็จ! ได้เพิ่ม ${timeBonus} วินาที`);
            break;

        case 'cutOne':
        case 'fiftyFifty':
             // Logic สำหรับการตัดตัวเลือก
             const allButtons = document.querySelectorAll('.live-answer-btn');
             if (allButtons.length === 0) { showMessage("❌ ไอเทมนี้ใช้ได้เฉพาะกับข้อสอบแบบตัวเลือกเท่านั้นครับ"); return; }
             
             const hiddenFlag = `hiddenOptions_q${qIndex}_p${playerName}`;
             const prevHidden = JSON.parse(sessionStorage.getItem(hiddenFlag) || '[]');
             
             let corrIdx;
             // เช็คประเภทคำถามเพื่อหาข้อถูก
             const qType = q.questionType || gameData.shuffledQuiz.quizType;
             if (qType === 'true_false') { 
                 corrIdx = (String(q.correctAnswer).toLowerCase() === 'true') ? 0 : 1; 
             } else { 
                 corrIdx = q.correctAnswerIndex; 
             }

             // หาปุ่มที่เป็นข้อผิด และยังไม่ถูกซ่อน
             const badBtns = Array.from(allButtons).filter(btn => parseInt(btn.dataset.value) !== corrIdx && !prevHidden.includes(btn.dataset.value));
             
             if (badBtns.length === 0) { showMessage("ไม่เหลือตัวเลือกผิดให้ตัดแล้วครับ!"); return; }
             
             shuffleArray(badBtns); // สุ่มข้อผิดที่จะตัด
             
             const count = itemId === 'cutOne' ? 1 : 2;
             const itemsToHide = [];

             // ลูปซ่อนปุ่มตามจำนวน
             for(let i=0; i<count; i++) {
                 if(badBtns[i]) {
                     badBtns[i].classList.add('hidden'); // ซ่อนปุ่มทันที
                     itemsToHide.push(badBtns[i].dataset.value); 
                 }
             }
             
             // บันทึกลง sessionStorage เพื่อให้คงสถานะไว้ถ้ารีเฟรช
             const newHidden = [...prevHidden, ...itemsToHide];
             sessionStorage.setItem(hiddenFlag, JSON.stringify(newHidden));
             
             showMessage(itemId === 'cutOne' ? "⚡️ ตัดตัวเลือกผิดออกไป 1 ข้อแล้ว!" : "⚡️ 50:50 ทำงาน! ตัดตัวเลือกผิดออกไปแล้ว!");
             break;
             
        default: 
            // กรณีเผื่อไว้สำหรับไอเทมอื่นๆ ในอนาคต
            showMessage(`ใช้ไอเทม ${itemId} แล้ว!`);
    }
}

async function startSkillPractice(rawQuestionText) {
    // 1. แสดงสถานะกำลังโหลดให้นักเรียนเห็น
    studentResultArea.classList.add('hidden'); // ซ่อนหน้าผลสอบเดิม
    studentQuizArea.innerHTML = `
        <div class="text-center p-8">
            <div class="loader mx-auto"></div>
            <p class="mt-4 text-gray-600">กำลังวิเคราะห์หัวข้อและเตรียมชุดแบบฝึกพิเศษ...</p>
        </div>
    `;
    studentQuizArea.classList.remove('hidden');

    try {
        // 2. **ขั้นตอนใหม่ที่สำคัญที่สุด**: เรียก AI เพื่อแปลงคำถามดิบให้เป็นหัวข้อมาตรฐาน
        const standardTopic=window.MKMStudentAIEndpoint?await getStandardizedTopic(rawQuestionText):rawQuestionText;
        console.log(`คำถามดิบ: "${rawQuestionText}" -> หัวข้อมาตรฐาน: "${standardTopic}"`);
        
        // อัปเดต UI ให้แสดงหัวข้อที่ถูกต้องแก่นักเรียน
        studentQuizArea.querySelector('p').textContent = `กำลังเตรียมชุดแบบฝึกพิเศษสำหรับหัวข้อ: "${standardTopic}"...`;

        // 3. ค้นหาคำถามใน "คลังแบบฝึกฝน" ด้วย "หัวข้อมาตรฐาน" ที่ได้มา
        const practiceBankRef = collection(db, `artifacts/${appId}/public/data/practiceBank`);
        const q = query(practiceBankRef, where("topic", "==", standardTopic));
        const snapshot = await getDocs(q);

        // 4. ตรวจสอบว่ามีคำถามในคลังเพียงพอหรือไม่
        if (snapshot.docs.length >= 3) {
            // 4.1 --> กรณีเจอ (Cache Hit): ใช้คำถามจากคลัง
            console.log(`พบข้อสอบ ${snapshot.docs.length} ข้อในคลังสำหรับหัวข้อ "${standardTopic}". กำลังสุ่มเลือกมาใช้งาน...`);
            
            let questionsFromBank = snapshot.docs.map(doc => doc.data());
            
            shuffleArray(questionsFromBank);
            
            const drillData = {
                topic: standardTopic,
                questions: questionsFromBank.slice(0, 3) // เลือกมา 3 ข้อ
            };

            displaySkillPracticeDrill(drillData);

        } else {
            // 4.2 --> กรณีไม่เจอ (Cache Miss): เรียก AI สร้างใหม่
            console.log(`ไม่พบข้อสอบในคลังสำหรับหัวข้อ "${standardTopic}". กำลังเรียก AI สร้างใหม่...`);
            
            if(!window.MKMStudentAIEndpoint){const qs=(currentDisplayedQuiz?.questions||[]).filter(q=>Array.isArray(q.options)&&Number.isInteger(q.correctAnswerIndex)&&q.options[q.correctAnswerIndex]!==undefined);const same=qs.filter(q=>String(q.questionText||q.stem)===String(rawQuestionText));if(!same.length)throw Error('ไม่พบคำถามสำหรับฝึกซ้ำ');displaySkillPracticeDrill({topic:'ฝึกทบทวนจากข้อเดิม',questions:same.slice(0,3)});return;}
            const drillData = await generatePracticeQuestions(standardTopic);
            
            // **ขั้นตอนสำคัญ:** บันทึกคำถามใหม่ลงคลังด้วย "หัวข้อมาตรฐาน"
            await saveDrillToPracticeBank(drillData, standardTopic);
            
            displaySkillPracticeDrill(drillData);
        }

    } catch (error) {
        console.error("ล้มเหลวในการเริ่มโหมดฝึกฝนทักษะ:", error);
        showMessage("ขออภัย, ไม่สามารถสร้างชุดแบบฝึกได้ในขณะนี้ กรุณาลองใหม่ภายหลัง");
        studentQuizArea.classList.add('hidden');
        studentResultArea.classList.remove('hidden');
    }
}

async function saveDrillToPracticeBank(drillData, standardTopic) { // <--- เพิ่ม standardTopic ตรงนี้
    const practiceBankRef = collection(db, `artifacts/${appId}/public/data/practiceBank`);
    const batch = writeBatch(db);

    drillData.questions.forEach(q => {
        const newQuestionDoc = doc(practiceBankRef);
        batch.set(newQuestionDoc, {
            topic: standardTopic, // <--- ตอนนี้ฟังก์ชันรู้จักแล้ว
            questionText: q.questionText,
            options: q.options,
            correctAnswerIndex: q.correctAnswerIndex,
            createdAt: serverTimestamp()
        });
    });

    try {
        await batch.commit();
        console.log(`บันทึกคำถามใหม่ ${drillData.questions.length} ข้อลง Practice Bank สำเร็จ`);
    } catch (error) {
        console.error("Error saving questions to practice bank:", error);
    }
}

async function getStandardizedTopic(questionText) {
    const prompt = `
        คุณคือผู้เชี่ยวชาญด้านหลักสูตรคณิตศาสตร์
        วิเคราะห์คำถามต่อไปนี้ และสรุปให้เป็น "หัวข้อ" ทางคณิตศาสตร์ที่สั้นและเป็นมาตรฐานที่สุด

        ตัวอย่าง:
        - คำถาม: "ผลลัพธ์ของ $12.5 \\div 0.5$ คือเท่าใด" -> หัวข้อ: "การหารทศนิยม"
        - คำถาม: "จงหา ค.ร.น. ของ 12 และ 18" -> หัวข้อ: "การหา ค.ร.น."
        - คำถาม: "$\\frac{1}{2} + \\frac{1}{4}$ มีค่าเท่าใด" -> หัวข้อ: "การบวกเศษส่วน"

        คำถามที่ต้องการวิเคราะห์: "${questionText}"

        ให้ตอบกลับมาเป็น JSON object ที่มี key "standardTopic" เท่านั้น
    `;
    const schema = { type: "OBJECT", properties: { standardTopic: { type: "STRING" } }, required: ["standardTopic"] };

    try {
        const result = await callAnalysisApi(prompt, schema);
        return result.standardTopic;
    } catch (error) {
        console.error("Failed to get standardized topic:", error);
        // หากล้มเหลว ให้ใช้คำถามเดิมเป็นหัวข้อไปก่อน (Fallback)
        return questionText;
    }
}

function mkm275RepairControls(s){
 return s.replace(/\f(rac\b)/g,'\\f$1').replace(/\t(imes\b|ext\b|an\b|frac\b)/g,'\\t$1')
  .replace(/\x08(inom\b)/g,'\\b$1').replace(/\r(ight\b)/g,'\\r$1').replace(/\n(eq\b)/g,'\\n$1')
  .replace(/\\{2,}(?=(?:frac|dfrac|tfrac|sqrt|times|div|cdot|pm|leq|geq|neq|text|left|right|sin|cos|tan|pi|log|ln|binom)\b)/g,'\\');
}

function mkm275MathCore(s){
 return mkm275RepairControls(s).replace(/(^|[^\\\w])((?:dfrac|tfrac|frac|sqrt|binom))(?=\s*\{)/g,'$1\\$2');
}

function mkm275GroupEnd(s,i){
 if(s[i]!=='{')return -1;let level=0;
 for(let j=i;j<s.length;j++){if(s[j]==='\\'&&/[{}]/.test(s[j+1]||'')){j++;continue;}if(s[j]==='{')level++;else if(s[j]==='}'&&!--level)return j+1;}
 return -1;
}

function mkm275PureMath(s){
 if(!s||s.length>1200||/[ก-๙\n\r]/.test(s))return false;
 const stripped=s.replace(/\\(?:frac|dfrac|tfrac|sqrt|times|div|cdot|pm|leq|geq|neq|le|ge|ne|approx|left|right|sin|cos|tan|pi|log|ln|binom|overline|underline|circ|alpha|beta|theta|degree|%|,|!|;| )/g,'');
 return !/[a-zA-Z]{2,}/.test(stripped)&&/^[\s\dA-Za-z{}()[\].,+\-*/=<>^_|:!%°×÷≤≥≠±·√−–—]+$/.test(stripped)&&/\d|\\(?:frac|sqrt|pi|alpha|theta)|[a-z]\^/.test(s);
}

function mkm275RepairMathText(value,standaloneFraction=false){
 if(typeof value!=='string'||!value)return value;
 const fast=/[\\$\x08\x0c]|\b(?:frac|dfrac|tfrac|sqrt|binom)\s*\{|\t(?:imes|ext|an|frac)\b/.test(value);
 if(!fast){if(standaloneFraction){const f=value.trim().match(/^([+-]?\d+)\s*\/\s*(\d+)$/);if(f&&Number(f[2])!==0)return '$\\frac{'+f[1]+'}{'+f[2]+'}$';if(/[\^√×÷]/.test(value)&&mkm275PureMath(value.trim()))return '$'+value.trim()+'$';}return value;}
 const repairSegment=seg=>{
  let s=mkm275MathCore(seg);const t=s.trim();
  if(!t)return s;
  const pure=t.replace(/\$+/g,'').replace(/\\[()[\]]/g,'').trim();
  const containsMacro=/\\(?:frac|dfrac|tfrac|sqrt|times|div|cdot|pm|leq|geq|neq|approx|left|right|sin|cos|tan|pi|log|ln|binom|alpha|beta|theta|overline|underline)\b/.test(pure);
  const delimiters=(t.match(/(?<!\\)\$/g)||[]).length;
  // Correct fully wrapped expressions stay unchanged; standalone partial/missing delimiters are repaired as one formula.
  if(mkm275PureMath(pure)&&(containsMacro||delimiters%2===1)&&!/^\$[^$]+\$\s+\$[^$]+\$$/.test(t)){
   if(/^\$[^$]+\$$/.test(t)||/^\$\$[^$]+\$\$$/.test(t)||/^\\\([^]*\\\)$/.test(t)||/^\\\[[^]*\\\]$/.test(t))return s;
   const leading=s.match(/^\s*/)[0],trailing=s.match(/\s*$/)[0];return leading+'$'+pure+'$'+trailing;
  }
  // Scan left-to-right: consume a bare macro and any orphan closing dollar before looking for a new math span.
  // This prevents two stray closing dollars on separate fractions from being mistaken for a paired opening/closing delimiter.
  let out='',i=0;
  while(i<s.length){
   const ch=s[i];
   if(s.startsWith('\\(',i)||s.startsWith('\\[',i)){const endToken=s[i+1]==='('? '\\)':'\\]';const end=s.indexOf(endToken,i+2);if(end>=0){out+=s.slice(i,end+2);i=end+2;continue;}}
   if(ch==='$'&&(i===0||s[i-1]!=='\\')){
    const delim=s.startsWith('$$',i)?'$$':'$';let end=s.indexOf(delim,i+delim.length);
    while(end>=0&&s[end-1]==='\\')end=s.indexOf(delim,end+delim.length);
    if(end>=0){out+=s.slice(i,end+delim.length);i=end+delim.length;continue;}
   }
   const match=s.slice(i).match(/^\$?\\(dfrac|tfrac|frac|sqrt|binom)\s*/);
   if(match){
    let end=mkm275GroupEnd(s,i+match[0].length);
    if(end>=0&&match[1]!=='sqrt'){let j=end;while(j<s.length&&/\s/.test(s[j]))j++;end=mkm275GroupEnd(s,j);}
    if(end>=0){out+='$'+s.slice(i,end).replace(/^\$/,'')+'$';i=end+(s[end]==='$'?1:0);continue;}
   }
   out+=ch;i++;
  }
  return out;
 };
 // No edits inside tags, attributes, or comments. Comparisons such as x<3 are not tags.
 return value.split(/(<!--[\s\S]*?-->|<\/?[A-Za-z][A-Za-z0-9:-]*(?:\s[^<>]*)?\/?>)/g).map((seg,i)=>i%2?seg:repairSegment(seg)).join('');
}

function mkm275FractionHTML(value){
 if(typeof value!=='string')return null;
 const f=value.trim().match(/^\$\s*(-?)\s*\\(?:dfrac|tfrac|frac)\s*\{([+-]?\d+(?:\.\d+)?)\}\s*\{([+-]?\d+(?:\.\d+)?)\}\s*\$$/);
 if(!f||Number(f[3])===0)return null;
 const sign=f[1],num=f[2],den=f[3];
 return sign+'<span class="fq-fraction" style="display:inline-grid;grid-template-rows:auto auto;vertical-align:middle;text-align:center;line-height:1.06em;font-size:.94em;position:relative;white-space:nowrap;margin:0 .12em"><span style="border-bottom:.072em solid currentColor;padding:.02em .22em .07em">'+num+'</span><span style="position:absolute;opacity:0;pointer-events:none;left:0;top:0;width:1px;overflow:hidden">/</span><span style="padding:.07em .22em .02em">'+den+'</span></span>';
}

async function generatePracticeQuestions(topic) {
    const prompt = `
        คุณคือติวเตอร์คณิตศาสตร์ที่มีความเชี่ยวชาญและใจดี
        ภารกิจของคุณคือสร้าง "ชุดแบบฝึก (Drill Set)" จำนวน 3 ข้อ สำหรับนักเรียนที่ต้องการฝึกฝนเพิ่มเติมในหัวข้อเฉพาะทาง
        
        หัวข้อที่ต้องการ: "${topic}"

        ข้อกำหนด:
        1.  สร้างโจทย์ปัญหาที่แตกต่างกัน 3 ข้อ โดยไล่ระดับจากง่ายไปยาก
        2.  โจทย์ต้องมีความหลากหลาย อาจมีทั้งโจทย์คำนวณและโจทย์ปัญหาสถานการณ์
        3.  คำถามต้องเป็นแบบ "ปรนัย 4 ตัวเลือก" เท่านั้น

        ${simpleMathPrompt} // ใช้ prompt เดิมที่เรามีอยู่แล้ว
    `;
    
    // ใช้ Schema เดิมสำหรับคำถามปรนัย (mcqSchema)
    const mcqSchema = { type: "OBJECT", properties: { questionText: { type: "STRING" }, options: { type: "ARRAY", items: { type: "STRING" } }, correctAnswerIndex: { type: "NUMBER" } }, required: ["questionText", "options", "correctAnswerIndex"] };
    const finalSchema = { type: "OBJECT", properties: { topic: { type: "STRING" }, questions: { type: "ARRAY", items: mcqSchema } }, required: ["topic", "questions"] };

    // เรียกใช้ฟังก์ชัน API ที่มีอยู่แล้ว
    return await callAnalysisApi(prompt, finalSchema);
}

function displaySkillPracticeDrill(drillData) {
    let currentDrillIndex = 0;
    const questions = drillData.questions;

    const renderDrillQuestion = () => {
        const q = questions[currentDrillIndex];
        const html = `
            <div class="p-4">
                <p class="text-sm text-gray-500 text-center">ฝึกฝนข้อที่ ${currentDrillIndex + 1} / ${questions.length}</p>
                <div class="my-4 p-4 border rounded-lg bg-gray-50">
                    <p class="font-semibold mb-3">${fqFractionDisplay(q,q.questionText)}</p>
                    <div id="drill-options" class="space-y-2">
                        ${q.options.map((opt, i) => `
                            <div>
                                <input type="radio" id="drill_opt_${i}" name="drill_answer" value="${i}" class="mr-2 accent-indigo-600">
                                <label for="drill_opt_${i}">${fqFractionDisplay(q,opt)}</label>
                            </div>
                        `).join('')}
                    </div>
                </div>
                <div id="drill-feedback" class="hidden my-4 p-3 rounded-lg"></div>
                <div class="flex justify-between items-center mt-4">
                    <button id="hint-btn" class="bg-gray-200 text-gray-700 py-2 px-4 rounded-lg hover:bg-gray-300">
                        <i class="fas fa-lightbulb"></i> ขอคำใบ้
                    </button>
                    <button id="check-answer-btn" class="bg-blue-600 text-white py-2 px-5 rounded-lg font-semibold hover:bg-blue-700">
                        ตรวจคำตอบ
                    </button>
                    <button id="next-drill-btn" class="hidden bg-green-600 text-white py-2 px-5 rounded-lg font-semibold hover:bg-green-700">
                        ข้อต่อไป <i class="fas fa-arrow-right"></i>
                    </button>
                </div>
            </div>
        `;
        studentQuizArea.innerHTML = html;
        if (window.MathJax) MathJax.typesetPromise([studentQuizArea]);

        // --- เพิ่ม Event Listeners สำหรับปุ่มในโหมดฝึกฝน ---
        document.getElementById('hint-btn').addEventListener('click', async () => {
             const hint = await getHintForQuestion(q.questionText);
             showMessage(hint); // ใช้ modal เดิมแสดงคำใบ้
        });

        document.getElementById('check-answer-btn').addEventListener('click', () => {
            const userAnswer = document.querySelector('input[name="drill_answer"]:checked');
            if (!userAnswer) {
                showMessage("กรุณาเลือกคำตอบก่อนครับ");
                return;
            }

            const feedbackEl = document.getElementById('drill-feedback');
            const isCorrect = parseInt(userAnswer.value) === Number(q.correctAnswerIndex);

            if (isCorrect) {
                feedbackEl.className = 'my-4 p-3 rounded-lg bg-green-100 text-green-800';
                feedbackEl.innerHTML = `<strong><i class="fas fa-check-circle"></i> ถูกต้องครับ!</strong>`;
            } else {
                feedbackEl.className = 'my-4 p-3 rounded-lg bg-red-100 text-red-800';
                feedbackEl.innerHTML = `<strong><i class="fas fa-times-circle"></i> ยังไม่ถูกนะ</strong>`;
            }
            feedbackEl.classList.remove('hidden');
			if (window.MathJax) MathJax.typesetPromise([feedbackEl]);
            
            // ซ่อน/แสดงปุ่ม
            document.getElementById('check-answer-btn').classList.add('hidden');
            document.getElementById('hint-btn').classList.add('hidden');
            document.getElementById('next-drill-btn').classList.remove('hidden');
        });

        document.getElementById('next-drill-btn').addEventListener('click', () => {
            currentDrillIndex++;
            if (currentDrillIndex < questions.length) {
                renderDrillQuestion();
            } else {
                // จบการฝึกฝน
                studentQuizArea.innerHTML = `
                    <div class="text-center p-8 bg-indigo-100 rounded-lg">
                        <i class="fas fa-award text-5xl text-indigo-500 mb-4"></i>
                        <h3 class="text-2xl font-bold">ฝึกฝนสำเร็จ!</h3>
                        <p class="mt-2">ยอดเยี่ยมมาก! หนูได้ทบทวนและฝึกฝนเพิ่มเติมแล้ว<br>กลับไปที่หน้าผลสอบเพื่อฝึกฝนหัวข้ออื่นต่อได้เลย</p>
                        <button id="back-to-results-btn" class="mt-4 bg-blue-600 text-white py-2 px-5 rounded-lg font-semibold">กลับไปหน้าผลสอบ</button>
                    </div>
                `;
                document.getElementById('back-to-results-btn').addEventListener('click', () => {
                    studentQuizArea.classList.add('hidden');
                    studentResultArea.classList.remove('hidden');
                });
            }
        });
    };

    renderDrillQuestion(); // เริ่มแสดงผลข้อแรก
}

async function getHintForQuestion(questionText) {
    if(!window.MKMStudentAIEndpoint)return 'ลองอ่านโจทย์อีกครั้ง ระบุสิ่งที่โจทย์ให้มาและสิ่งที่ต้องการหา แล้วตรวจแต่ละตัวเลือก';
    const prompt = `สำหรับโจทย์คณิตศาสตร์ที่ว่า "${questionText}", ช่วยให้คำใบ้สั้นๆ 1-2 ประโยคเพื่อแนะแนวทางการคิด โดยห้ามเฉลยคำตอบโดยตรงเด็ดขาด`;
    const schema = { type: "OBJECT", properties: { hint: { type: "STRING" } }, required: ["hint"] };
    
    try {
        const result = await callAnalysisApi(prompt, schema);
        return result.hint;
    } catch (error) {
        console.error("Failed to get hint:", error);
        return "ขออภัย, ไม่สามารถสร้างคำใบ้ได้ในขณะนี้";
    }
}

function proceedToNextQuestion(answerData) {
    // 1. เก็บคำตอบที่สมบูรณ์แล้ว
    studentAnswersPerQuestion.push(answerData);
    
    // 2. เลื่อนไปยังคำถามข้อถัดไป
    currentQuestionIndex++;

    // 3. ตรวจสอบว่าทำครบทุกข้อหรือยัง
    if (currentQuestionIndex >= currentDisplayedQuiz.questions.length) {
        // ถ้าครบแล้ว ให้สรุปผล
        finalizePerQuestionQuiz();
    } else {
        // ถ้ายังไม่ครบ ให้แสดงข้อถัดไป
        renderPerQuestionView();
    }
}

function getCentralPotHTML(gameData) {
    // ▼▼▼ [แก้ไข] ถ้าเป็นโหมดสอบจริง (exam_strict) ให้ซ่อนทันที ▼▼▼
    if (gameData.gameVariant === 'exam_strict') return '';
    // ▲▲▲

    const potValue = gameData.centralPot || 0;
    const isMarketMode = gameData.isBlackMarketEnabled === true || mkm293WagerAllowed(gameData);

    // ถ้าไม่ได้เปิดโหมดตลาดมืด ไม่ต้องแสดง
    if (!isMarketMode) return '';

    // ถ้ากองกลางเป็น 0 แสดงแบบเรียบๆ
    if (potValue === 0) {
        return `
            <div class="flex items-center gap-2 bg-black/20 px-3 py-1 rounded-full border border-white/10 text-gray-300 text-sm">
                <i class="fas fa-sack-dollar"></i>
                <span>กองกลาง: 0</span>
            </div>
        `;
    }

    // ถ้ามีเงินในกองกลาง ให้แสดงแบบสีทองและมี Animation
    return `
        <div class="flex items-center gap-2 bg-gradient-to-r from-yellow-500 to-amber-600 text-white px-4 py-1 rounded-full border-2 border-yellow-200 shadow-lg shadow-yellow-500/50 animate-pulse transform hover:scale-105 transition-transform cursor-help" title="เงินรางวัลส่วนเกินจากรอบที่แล้ว จะถูกนำมาหารเพิ่มให้ผู้ชนะในรอบนี้!">
            <i class="fas fa-sack-dollar text-xl animate-bounce"></i>
            <span class="font-bold text-lg drop-shadow-md">กองกลาง: ${potValue.toLocaleString()}</span>
        </div>
    `;
}

function showMessage(message, onConfirm = null) {
    // [แก้ไข] เปลี่ยนจาก .textContent เป็น .innerHTML 
    // และ .replace(/\n/g, '<br>') เพื่อให้รองรับการขึ้นบรรทัดใหม่
    modalMessage.innerHTML = message.replace(/\n/g, '<br>');
    
    modalConfirmAction = onConfirm; 
    messageModal.classList.remove('hidden');
}

function showConfirmation(message, onConfirm, onCancel = null) { // <-- แก้ไขบรรทัดนี้
            document.getElementById('confirmation-message').textContent = message;
            document.getElementById('confirmation-modal').querySelector('h3').textContent = 'ยืนยันการกระทำ';
            confirmAction = onConfirm;
            cancelAction = onCancel; // <-- เพิ่มบรรทัดนี้
            confirmationModal.classList.remove('hidden');
        }

async function logBehaviorEvent(eventType, details = {}) {
    if (!currentQuizData || !currentQuizData.id || !currentStudentName) {
        console.warn("ไม่สามารถบันทึกพฤติกรรมได้: ข้อมูลไม่ครบถ้วน");
        return;
    }

    const submissionRef = doc(db, `artifacts/${appId}/public/data/quizzes/${currentQuizData.id}/submissions`, currentStudentName);

    const logEntry = {
        event: eventType,
        timestamp: new Date().toISOString(),
        ...details
    };

    try {
        // พยายามอัปเดตเอกสารที่มีอยู่แล้วเท่านั้น
        await updateDoc(submissionRef, {
            behaviorLog: arrayUnion(logEntry)
        });
        console.log(`อัปเดตพฤติกรรมสำหรับ ${currentStudentName} สำเร็จ`);

    } catch (error) {
        // หากเกิดข้อผิดพลาด (เช่น หาเอกสารไม่เจอ) ให้บันทึกไว้ใน console แต่ไม่ต้องทำอะไรกับ UI
        if (error.code === 'not-found') {
            // นี่คือจุดที่ถูกต้อง: เมื่อหาเอกสารไม่เจอ ก็ไม่ต้องทำอะไรเลย
            // เพราะยังไม่มีการส่งงานให้บันทึกพฤติกรรมได้
            console.warn(`ไม่พบเอกสารการส่งงานของ ${currentStudentName} จึงไม่สามารถบันทึก behavior log ได้ (นี่คือเหตุการณ์ปกติ)`);
        } else {
            // หากเป็นข้อผิดพลาดอื่นๆ
            console.error("เกิดข้อผิดพลาดในการบันทึกพฤติกรรม:", error);
        }
    }
}

const simpleMathPrompt = "กฎเหล็ก: นิพจน์ทางคณิตศาสตร์ทั้งหมดต้องอยู่ในรูปแบบ LaTeX ที่ถูกต้อง และต้องถูกห่อหุ้มด้วยเครื่องหมายดอลลาร์ ($) เพียงคู่เดียว";

function exitFullscreen() {
            if (document.exitFullscreen) {
                document.exitFullscreen().catch(err => console.error(err));
            } else if (document.webkitExitFullscreen) { /* Safari */
                document.webkitExitFullscreen();
            } else if (document.msExitFullscreen) { /* IE11 */
                document.msExitFullscreen();
            }
        }

function enterFullscreen() {
    const elem = document.documentElement; // ตัวแทนของทั้งหน้าเว็บ
    if (elem.requestFullscreen) {
        elem.requestFullscreen().catch(err => {
            console.error(`Error attempting to enable full-screen mode: ${err.message} (${err.name})`);
        });
    } else if (elem.webkitRequestFullscreen) { /* Safari */
        elem.webkitRequestFullscreen();
    } else if (elem.msRequestFullscreen) { /* IE11 */
        elem.msRequestFullscreen();
    }
}

function handleCheatingEvent() {
    // ถ้ากำลังอยู่ในช่วง Cooldown ให้เมินอีเวนต์นี้ไปเลย
    if (cheatDetectionTimeout) return;

    // ถ้าไม่ใช่ช่วง Cooldown ให้เริ่มทำงาน
    cheatAttempts++;
    logBehaviorEvent('screen_exit', { attemptNumber: cheatAttempts });

    if (cheatAttempts >= maxCheatAttempts) {
        isQuizActive = false;
        showMessage(`ตรวจพบการออกจากหน้าจอครบ ${maxCheatAttempts} ครั้ง ระบบได้ทำการส่งคำตอบของคุณอัตโนมัติ`);

        if (document.getElementById('quiz-form')) {
            handleSubmitQuiz(null);
        } else {
            finalizePerQuestionQuiz();
        }
        document.removeEventListener('visibilitychange', handleVisibilityChange);
        document.removeEventListener('fullscreenchange', handleFullscreenChange);
    } else {
        showMessage(
            `คำเตือน (${cheatAttempts}/${maxCheatAttempts}): กรุณาอย่าออกจากหน้าจอระหว่างทำแบบทดสอบ`,
            enterFullscreen 
        );
    }

    // เริ่ม Cooldown: ตั้งเวลา 500 มิลลิวินาที (0.5 วินาที)
    // ในช่วงเวลานี้ ฟังก์ชันนี้จะไม่ทำงานอีก
    cheatDetectionTimeout = setTimeout(() => {
        cheatDetectionTimeout = null; // เมื่อครบเวลา ให้เคลียร์ Cooldown
    }, 500);
}

function handleVisibilityChange() {
    if (currentMode === 'admin-testing' || !isQuizActive) return;
    if (document.visibilityState === 'hidden') {
        handleCheatingEvent();
    } else if (document.visibilityState === 'visible') {
        console.log("กลับเข้าสู่หน้าจอแบบทดสอบแล้ว, กำลังรีเซ็ตระบบป้องกัน...");
        requestWakeLock();
        resetDimTimer();
    }
}

function handleFullscreenChange() {
    if (currentMode === 'admin-testing' || !isQuizActive) return;
    if (!document.fullscreenElement) {
        handleCheatingEvent();
    }
}

function renderLeaderboard(profiles, tableBodyId) {
            const tableBody = document.getElementById(tableBodyId);
            if (!profiles || profiles.length === 0) {
                tableBody.innerHTML = '<tr><td colspan="4" class="text-center p-4 text-gray-500">ยังไม่มีข้อมูลคะแนนสำหรับตารางผู้นำ</td></tr>';
                return;
            }

            // --- Advanced Ranking ---
            profiles.sort((a, b) => {
                // 1. Primary: Total Points
                const pointsDiff = (b.totalPoints || 0) - (a.totalPoints || 0);
                if (pointsDiff !== 0) return pointsDiff;

                // 2. Secondary: Number of Specialist (👩‍🚀) badges
                const specialistDiff = (b.badgesCount?.specialist || 0) - (a.badgesCount?.specialist || 0);
                if (specialistDiff !== 0) return specialistDiff;

                // 3. Tertiary: Number of First Try Ace (🚀) badges
                const firstTryAceDiff = (b.badgesCount?.first_try_ace || 0) - (a.badgesCount?.first_try_ace || 0);
                if (firstTryAceDiff !== 0) return firstTryAceDiff;

                // 4. Quaternary: Number of Perfect Score (👑) badges
                const perfectScoreDiff = (b.badgesCount?.perfect_score || 0) - (a.badgesCount?.perfect_score || 0);
                if (perfectScoreDiff !== 0) return perfectScoreDiff;
                
                // 5. Quinary: Number of Quick Thinker (⚡️) badges
                const quickThinkerDiff = (b.badgesCount?.quick_thinker || 0) - (a.badgesCount?.quick_thinker || 0);
                if (quickThinkerDiff !== 0) return quickThinkerDiff;

                // 6. Final: Alphabetical by name
                return a.studentName.localeCompare(b.studentName, 'th');
            });

            let html = '';
            profiles.forEach((profile, index) => {
                const rank = index + 1;
                const badgesCount = profile.badgesCount || {};

                let badgesHTML = '';
                const badgeOrder = ['specialist', 'perfect_score', 'first_try_ace', 'quick_thinker'];

                badgeOrder.forEach(badgeId => {
                    if (badgesCount[badgeId] > 0) {
                        const badgeInfo = Object.values(BADGES).find(b => b.id === badgeId);
                        if (badgeInfo) {
                            if (badgeId === 'specialist') {
                                // For specialist, just show the icon
                                badgesHTML += `
                                    <span class="inline-flex items-center mx-1" title="${badgeInfo.name}">
                                        <i class="fas ${badgeInfo.icon} text-lg"></i>
                                    </span>
                                `;
                            } else {
                                // For others, show icon and count
                                badgesHTML += `
                                    <span class="inline-flex items-center mx-1" title="${badgeInfo.name} (${badgesCount[badgeId]} ครั้ง)">
                                        <i class="fas ${badgeInfo.icon} text-lg"></i>
                                        <span class="ml-1 text-sm font-semibold">${badgesCount[badgeId]}</span>
                                    </span>
                                `;
                            }
                        }
                    }
                });

                html += `
                    <tr class="hover:bg-gray-50">
                        <td class="py-2 px-4 border-b text-center font-bold">${rank}</td>
                        <td class="py-2 px-4 border-b">${profile.studentName}</td>
                        <td class="py-2 px-4 border-b text-center font-semibold text-indigo-600">${(profile.totalPoints || 0).toLocaleString()}</td>
                        <td class="py-2 px-4 border-b">${badgesHTML || '-'}</td>
                    </tr>
                `;
            });
            tableBody.innerHTML = html;
        }

function displayLoopScreen(score, totalQuestions, displaySetting) {
    let scoreHtml = '';
    if (displaySetting !== 'show_pass_fail_only') {
        scoreHtml = `<p class="text-gray-700 mt-2">คะแนนของคุณคือ <strong class="text-xl">${score} / ${totalQuestions}</strong></p>`;
    }

    const html = `
        <div class="text-center p-8 bg-red-100 rounded-lg fade-in">
            <i class="fas fa-redo-alt text-5xl text-red-500 mb-4 animate-spin [animation-duration:2s]"></i>
            <h3 class="text-2xl font-bold text-red-800">ยังไม่ผ่านเกณฑ์นะ!</h3>
            ${scoreHtml}
            <p class="text-gray-600">สู้ๆ ลองใหม่อีกครั้งเพื่อทบทวนความเข้าใจนะ</p>
            <button id="retake-quiz-loop-btn" class="mt-6 bg-red-600 text-white py-3 px-6 rounded-lg font-semibold hover:bg-red-700 transition-transform hover:scale-105">
                ทำแบบทดสอบอีกครั้ง
            </button>
        </div>
    `;
    studentResultArea.innerHTML = html;
    studentResultArea.classList.remove('hidden');
    studentQuizArea.classList.add('hidden');

    document.getElementById('retake-quiz-loop-btn').addEventListener('click', () => {
        // --- [ เพิ่มโค้ด 1 บรรทัดนี้เข้ามาครับ ] ---
        studentResultArea.classList.add('hidden'); // สั่งซ่อนหน้าจอ "ยังไม่ผ่านเกณฑ์" ก่อน
        
        quizStartTime = new Date();
        displayQuizForStudent(currentQuizData);
    });
}

function renderQuizLeaderboard(submissions, quizData, tableBodyId) {
    const tableBody = document.getElementById(tableBodyId);
    const isStudentView = tableBodyId === 'student-quiz-leaderboard-table-body';
    
    // --- [แก้ไข] 1. คำนวณคะแนนเต็มรวม (Weighted Max Score) ---
    let totalMaxScore = 0;
    const typeScoring = quizData.settings?.typeScoring || { mcq: 1, sa: 1, tf: 1 };
    
    if (quizData.questions && quizData.questions.length > 0) {
        quizData.questions.forEach(q => {
            const qType = q.questionType || quizData.quizType;
            let weight = 1;
            
            weight = getQuestionWeight(quizData,q);
            totalMaxScore += weight;
        });
    } else {
        totalMaxScore = 1; // กันหารด้วย 0 กรณีไม่มีข้อสอบ
    }
    // -------------------------------------------------------

    // --- ส่วนหัวตารางที่ทำให้คลิกได้ ---
    const table = document.getElementById(tableBodyId).closest('table');
    if (table && !isStudentView) {
        const thead = table.querySelector('thead');
        thead.innerHTML = `
            <tr class="bg-gray-100">
                <th class="py-2 px-4 border-b text-center w-16">อันดับ</th>
                <th class="py-2 px-4 border-b text-left sortable-header" data-sort="studentName" style="cursor: pointer;">ชื่อนักเรียน</th>
                <th class="py-2 px-4 border-b text-center sortable-header" data-sort="bestScore" style="cursor: pointer;">คะแนนดีที่สุด</th>
                <th class="py-2 px-4 border-b text-center">ผล</th>
                <th class="py-2 px-4 border-b text-center sortable-header" data-sort="points" style="cursor: pointer;">Points (ครั้งล่าสุด)</th>
                <th class="py-2 px-4 border-b text-center sortable-header" data-sort="attempts" style="cursor: pointer;">จำนวนครั้งที่ทำ</th>
                <th class="py-2 px-4 border-b text-left sortable-header" data-sort="latestSubmittedAt" style="cursor: pointer;">เวลาที่ส่งล่าสุด</th>
                <th class="py-2 px-4 border-b text-left">ป้ายรางวัล</th>
            </tr>
        `;
    }

    if (!submissions || submissions.length === 0) {
        tableBody.innerHTML = `<tr><td colspan="${isStudentView ? 6 : 8}" class="text-center p-4 text-gray-500">ยังไม่มีนักเรียนส่งแบบทดสอบนี้</td></tr>`;
        return;
    }

    // --- ส่วน Logic การจัดเรียงข้อมูล ---
    const submissionsCopy = [...submissions]; 
    submissionsCopy.sort((a, b) => {
        let valA, valB;
        switch (quizLeaderboardSortBy) {
            case 'studentName':
                valA = a.studentName || '';
                valB = b.studentName || '';
                return quizLeaderboardSortOrder === 'asc' ? valA.localeCompare(valB, 'th') : valB.localeCompare(valA, 'th');
            case 'points':
                valA = a.points || 0;
                valB = b.points || 0;
                break;
            case 'attempts':
                valA = a.attempts?.length || 1;
                valB = b.attempts?.length || 1;
                break;
            case 'latestSubmittedAt':
                valA = new Date(a.latestSubmittedAt);
                valB = new Date(b.latestSubmittedAt);
                break;
            case 'bestScore':
            default:
                valA = a.bestScore;
                valB = b.bestScore;
                break;
        }
        if (valA < valB) return quizLeaderboardSortOrder === 'asc' ? -1 : 1;
        if (valA > valB) return quizLeaderboardSortOrder === 'asc' ? 1 : -1;
        return 0; 
    });

    // --- ส่วนการสร้างตาราง ---
    const isRemedialQuiz = quizData.isRemedial === true;
    // ปรับเกณฑ์ผ่านให้เทียบกับคะแนนเต็มรวม (ถ้าไม่ได้ตั้งค่าตายตัวไว้)
    const passingScore = quizData.settings?.passingScore ?? (totalMaxScore / 2);

    let html = '';
    submissionsCopy.forEach((sub, index) => {
        const rank = index + 1;
        let resultHtml = '<td class="py-2 px-4 border-b text-center">-</td>';
        
        // เช็คผล ผ่าน/ไม่ผ่าน
        if (isRemedialQuiz || passingScore !== -1) {
            let isPass = isRemedialQuiz ? (sub.bestScore === totalMaxScore) : (sub.bestScore >= passingScore);
            const resultClass = isPass ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800';
            const resultText = isPass ? 'ผ่าน' : 'ไม่ผ่าน';
            resultHtml = `<td class="py-2 px-4 border-b text-center"><span class="text-xs font-medium px-2.5 py-0.5 rounded-full ${resultClass}">${resultText}</span></td>`;
        }
        
        const latestAttempt = sub.attempts[sub.attempts.length - 1];
        const badgesHTML = (latestAttempt.badges || [])
            .map(badgeId => {
                const badgeInfo = Object.values(BADGES).find(b => b.id === badgeId);
                return badgeInfo ? `<span title="${badgeInfo.name}"><i class="fas ${badgeInfo.icon} mx-1 text-lg"></i></span>` : '';
            }).join('');
            
        // --- [แก้ไข] ใช้ totalMaxScore แทน totalQuestions ที่เป็นจำนวนข้อ ---
        html += `
            <tr class="hover:bg-gray-50">
                <td class="py-2 px-4 border-b text-center font-bold">${rank}</td>
                <td class="py-2 px-4 border-b">${sub.studentName}</td>
                <td class="py-2 px-4 border-b text-center font-bold text-green-600">${sub.bestScore} / ${totalMaxScore}</td>
                ${resultHtml}
                <td class="py-2 px-4 border-b text-center font-semibold text-blue-600">${(sub.points || 0).toLocaleString()}</td>
                ${isStudentView ? "" : `<td class="py-2 px-4 border-b text-center">${sub.attempts?.length || 1}</td>`}
                ${isStudentView ? "" : `<td class="py-2 px-4 border-b text-sm text-gray-600">${new Date(sub.latestSubmittedAt).toLocaleString('th-TH')}</td>`}
                <td class="py-2 px-4 border-b">${badgesHTML || '-'}</td>
            </tr>
        `;
    });
    tableBody.innerHTML = html;

    // --- ส่วนแสดงสัญลักษณ์ ▲ ▼ ---
    if (table && !isStudentView) {
        table.querySelectorAll('thead .sortable-header').forEach(th => {
            const indicator = th.querySelector('.sort-indicator');
            if (indicator) indicator.remove(); 
            if (th.dataset.sort === quizLeaderboardSortBy) {
                th.innerHTML += `<span class="sort-indicator ml-2">${quizLeaderboardSortOrder === 'asc' ? '▲' : '▼'}</span>`;
            }
        });
    }
}

async function handleLoadQuiz() {
    // 1. Reset ค่าชื่อนักเรียนก่อนเสมอ เพื่อความปลอดภัย
    currentStudentName = null; 

    const quizIdInput = document.getElementById('quiz-id-input');
    const quizId = quizIdInput.value.trim();
    if (!quizId) {
        showMessage("กรุณาป้อนรหัสแบบทดสอบ");
        return;
    }

    loadQuizBtn.disabled = true;
    loadQuizBtn.innerHTML = '<i class="fas fa-spinner fa-spin mr-2"></i>กำลังโหลด...';

    try {
        const quizDocRef = doc(db, `artifacts/${appId}/public/data/quizzes`, quizId);
        const quizDocSnap = await getDoc(quizDocRef);

        if (!quizDocSnap.exists()) {
            showMessage("ไม่พบแบบทดสอบสำหรับรหัสนี้");
            return;
        }

        // ใช้บรรทัดเดิมของคุณเพื่อให้เข้ากับ index.html
        currentQuizData = { id: quizDocSnap.id, ...quizDocSnap.data() };

        // Check Quiz Status (ใช้ Logic เดิมของคุณเป๊ะๆ)
        const status = currentQuizData.status || 'active';
        const now = new Date();
        if (status === 'inactive') {
            showMessage("แบบทดสอบนี้ปิดใช้งานอยู่");
            return;
        }
        if (status === 'scheduled') {
            const startTime = currentQuizData.startTime ? new Date(currentQuizData.startTime) : null;
            const endTime = currentQuizData.endTime ? new Date(currentQuizData.endTime) : null;
            
            if (startTime && now < startTime) {
                showMessage(`แบบทดสอบนี้จะเปิดให้ทำในวันที่ ${startTime.toLocaleString('th-TH', { hour12: false })}`);
                return;
            }
            if (endTime && now > endTime) {
                showMessage("แบบทดสอบนี้หมดเวลาแล้ว");
                return;
            }
        }
        
        const projectId = currentQuizData.projectId;
        currentProjectId = projectId; // <-- คงบรรทัดนี้ไว้ตามเดิม เพื่อให้ Global State ทำงานถูกต้อง

        // ==================================================================
        // 🔥 จุดเปลี่ยนสำคัญ (The Logic Fork) 🔥
        // ==================================================================
        
        // กรณีที่ 1: เป็นข้อสอบซ่อม (New Path)
        // เราเช็คว่ามี flag isRemedial และมีชื่อนักเรียนระบุมาหรือไม่
        if (currentQuizData.isRemedial && currentQuizData.remedialFor) {
            
            // ลัดขั้นตอน: ไม่ต้องโหลด Project เพื่อเอา Dropdown ชื่อเพื่อน
            // เพราะข้อสอบซ่อม ระบุตัวคนทำมาชัดเจนแล้ว
            currentStudentName = currentQuizData.remedialFor;
            
            // เรียกหน้าจอเริ่มสอบแบบซ่อม (ต้องมีฟังก์ชันนี้จากการ copy มาจาก A.html)
            displayRemedialStartScreen(currentStudentName, currentQuizData.topic);

        } 
        // กรณีที่ 2: เป็นข้อสอบปกติ (Original Path)
        // โค้ดส่วนนี้คือของเดิมของคุณ 100% จะทำงานเมื่อไม่ใช่ข้อสอบซ่อม
        else {
            const projectDocRef = doc(db, `artifacts/${appId}/public/data/projects`, projectId);
            const projectDocSnap = await getDoc(projectDocRef);

            if (!projectDocSnap.exists()) {
                showMessage("เกิดข้อผิดพลาด: ไม่พบโปรเจคที่เกี่ยวข้องกับแบบทดสอบนี้");
                return;
            }
            
            const projectData = projectDocSnap.data();
            
            currentStudentProjectData = projectData; 
            displayStudentNameSelector(projectData.students, currentQuizData.topic);
        }
        // ==================================================================

    } catch (error) {
        console.error("Error loading quiz for student:", error);
        showMessage("เกิดข้อผิดพลาดในการโหลดแบบทดสอบ");
    } finally {
        loadQuizBtn.disabled = false;
        loadQuizBtn.innerHTML = '<i class="fas fa-search mr-2"></i>ค้นหาแบบทดสอบ';
    }
}

async function handleJoinLiveGame() { srPinPad('live'); }

function displayStudentNameSelector(students, topic) {
            const studentNameSelect = document.getElementById('student-name-select');
            document.getElementById('student-quiz-topic').textContent = `แบบทดสอบ: ${topic}`;
            
            if (!students || students.length === 0) {
                studentNameSelect.innerHTML = `<option value="">ไม่พบรายชื่อนักเรียนในโปรเจคนี้</option>`;
                startQuizBtn.disabled = true;
            } else {
                studentNameSelect.innerHTML = '<option value="">-- กรุณาเลือกชื่อ --</option>';
                students.forEach(name => {
                    const option = document.createElement('option');
                    option.value = name;
                    option.textContent = name;
                    studentNameSelect.appendChild(option);
                });
                startQuizBtn.disabled = false;
            }

            studentInitialView.classList.add('hidden');
            studentNameSelectionView.classList.remove('hidden');
        }

function shuffleArray(array) {
            for (let i = array.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [array[i], array[j]] = [array[j], array[i]];
            }
        }

function getShuffledQuiz(originalQuizData) {
            // สร้างสำเนาข้อมูลทั้งหมดเพื่อไม่ให้กระทบต้นฉบับ
            let processedQuiz = JSON.parse(JSON.stringify(originalQuizData)); 
            const shuffleSetting = processedQuiz.questions.some(q => q.onetGroup) ? 'none' : (processedQuiz.settings?.shuffle || 'none');

            if (shuffleSetting === 'none') {
                return processedQuiz; // ถ้าไม่สลับ ก็ส่งข้อมูลเดิมกลับไปเลย
            }

            // 1. สลับลำดับคำถาม (ถ้าตั้งค่าไว้)
            if (shuffleSetting === 'questions_only' || shuffleSetting === 'both') {
                shuffleArray(processedQuiz.questions);
            }

            // 2. สลับลำดับตัวเลือกในแต่ละคำถาม (ถ้าตั้งค่าไว้)
            if (shuffleSetting === 'choices_only' || shuffleSetting === 'both') {
                processedQuiz.questions.forEach(q => {
                    const questionType = q.questionType || processedQuiz.quizType;
                    // สลับตัวเลือกสำหรับ Multiple Choice
                    if (q.options) { 
                        let optionsToShuffle = q.options.map((opt, index) => ({
                            text: opt,
                            isCorrect: index === Number(q.correctAnswerIndex)
                        }));
                        shuffleArray(optionsToShuffle);
                        // อัปเดต options และ correctAnswerIndex ใหม่ตามลำดับที่สลับแล้ว
                        q.options = optionsToShuffle.map(opt => opt.text);
                        q.correctAnswerIndex = optionsToShuffle.findIndex(opt => opt.isCorrect);
                    }
                    // สลับตัวเลือกสำหรับ Matching
                    if (questionType === 'matching_item' && q.allResponses) {
                        shuffleArray(q.allResponses);
                    }
                });
            }
            
            return processedQuiz;
        }

function displayQuizForStudent(quizData) {
    studentQuizArea.classList.remove('hidden');
    currentDisplayedQuiz = getShuffledQuiz(quizData);

    // --- [ เริ่มส่วนที่แก้ไข ] ---
    // ตรวจสอบก่อนว่าไม่ใช่โหมดทดสอบของ Admin
    {
        // ถ้าไม่ใชโหมดทดสอบ ให้เปิดใช้งานฟีเจอร์ป้องกันทั้งหมด
        requestWakeLock(); // ป้องกันจอดับ

        isQuizActive = true;
        cheatAttempts = 0;
        document.addEventListener('fullscreenchange', handleFullscreenChange);
        document.addEventListener('visibilitychange', handleVisibilityChange);
        enterFullscreen(); // เข้าโหมดเต็มจอ

        // เริ่มต้นการจับเวลาสำหรับหรี่แสง
        window.addEventListener('mousemove', resetDimTimer);
        window.addEventListener('mousedown', resetDimTimer);
        window.addEventListener('touchstart', resetDimTimer);
        window.addEventListener('keydown', resetDimTimer);
        resetDimTimer(); // เริ่มนับครั้งแรก
    }
    // --- [ สิ้นสุดส่วนที่แก้ไข ] ---

    const timerMode = currentDisplayedQuiz.questions.some(q => q.onetGroup) && currentDisplayedQuiz.settings?.timerMode === 'per_question' ? 'none' : (currentDisplayedQuiz.settings?.timerMode || 'none');
    if (timerMode === 'whole_quiz') {
        renderFullQuizForm();
        startWholeQuizTimer(currentDisplayedQuiz.settings.timerDuration);
    } else if (timerMode === 'per_question') {
        currentQuestionIndex = 0;
        studentAnswersPerQuestion = [];
        renderPerQuestionView();
    } else {
        renderFullQuizForm();
    }
}

window.toggleMathDropdown = function(index) {
    const list = document.getElementById(`dropdown-list-${index}`);
    const allLists = document.querySelectorAll('[id^="dropdown-list-"]');
    
    // ปิด Dropdown อื่นๆ ก่อน
    allLists.forEach(el => {
        if (el.id !== `dropdown-list-${index}`) el.classList.add('hidden');
    });

    // สลับเปิด/ปิด อันที่คลิก
    if (list) list.classList.toggle('hidden');
};

window.selectMathOption = function(qIndex, optIndex) {
    const quiz = currentDisplayedQuiz;
    if (!quiz) return;

    const question = quiz.questions[qIndex];
    const selectedValue = question.allResponses[optIndex];

    // 1. อัปเดตค่าลงใน Hidden Input (เพื่อส่งฟอร์ม)
    const input = document.getElementById(`input-${qIndex}`);
    if (input) input.value = selectedValue;

    // 2. อัปเดตข้อความบนปุ่ม และสั่ง Render MathJax
    const displayBtn = document.getElementById(`selected-text-${qIndex}`);
    if (displayBtn) {
        displayBtn.innerHTML = fqFractionDisplay(question,selectedValue); // ใส่สูตรลงไป
        if (window.MathJax) MathJax.typesetPromise([displayBtn]); // แปลงสูตรทันที
        displayBtn.classList.add('text-indigo-700', 'font-bold'); // เปลี่ยนสีให้รู้ว่าเลือกแล้ว
    }

    // 3. ปิด Dropdown
    const list = document.getElementById(`dropdown-list-${qIndex}`);
    if (list) list.classList.add('hidden');
};

document.addEventListener('click', (e) => {
    if (!e.target.closest('.custom-math-dropdown')) {
        document.querySelectorAll('[id^="dropdown-list-"]').forEach(el => el.classList.add('hidden'));
    }
});

function renderFullQuizForm() {
    const confidenceScoringEnabled = currentDisplayedQuiz.settings?.isConfidenceScoringEnabled === true;
    const confidenceMode = currentDisplayedQuiz.settings?.confidenceMode || 'checkbox';
    
    // ตัวแปรสำหรับเช็คว่าแสดงหัวข้อ "จับคู่" ไปหรือยัง
    let hasShownMatchingHeader = false;

    let html = `
         <div id="timer-container" class="mb-4"></div>
         <div class="flex justify-between items-center mb-4">
             <div><h3 class="text-xl font-bold">แบบทดสอบ: ${currentDisplayedQuiz.topic}</h3>${currentDisplayedQuiz.onetQuestionCount ? `<p class="text-sm text-gray-600">${currentDisplayedQuiz.onetQuestionCount} ข้อ • ${currentDisplayedQuiz.questions.reduce((sum,q)=>sum+getQuestionWeight(currentDisplayedQuiz,q),0)} คะแนน</p>` : ''}</div>
             ${''}
         </div>
         <form id="quiz-form">
    `;
    
    currentDisplayedQuiz.questions.forEach((q, questionIndex) => {
        const questionType = q.questionType || currentDisplayedQuiz.quizType;
        const zIndexStyle = `z-index: ${100 - questionIndex};`;
        if(q.onetComplex){html+=onetComplexHTML(q,currentDisplayedQuiz,'cx'+questionIndex);return;}
        if (q.onetGroup) {
            const members = currentDisplayedQuiz.questions.map((item, idx) => ({item, idx})).filter(x => x.item.onetGroup?.id === q.onetGroup.id);
            if (members[0].idx !== questionIndex) return;
            html += renderOnetGroup(q.onetGroup, members, currentDisplayedQuiz);
            return;
        }
        // --- [ส่วนที่ 1] แสดงหัวข้อใหญ่ "จับคู่..." แค่ครั้งเดียว ---
        if (questionType === 'matching_item' && !hasShownMatchingHeader) {
            html += `
                <div class="w-full mb-6 p-4 bg-indigo-50 border-l-4 border-indigo-500 text-indigo-900 rounded-r-lg shadow-sm">
                    <h4 class="text-lg font-bold flex items-center">
                        <i class="fas fa-exchange-alt mr-3"></i> คำชี้แจง: จับคู่ข้อความต่อไปนี้ให้ถูกต้อง
                    </h4>
                </div>
            `;
            hasShownMatchingHeader = true; // ปักธงว่าแสดงแล้ว
        }
        // -----------------------------------------------------

        html += `<div class="mb-6 p-4 border rounded-lg bg-gray-50 relative" style="${zIndexStyle}">`;

        // --- [ส่วนที่ 2] ส่วนหัวข้อคำถาม (ถ้าไม่ใช่ Matching ให้แสดงปกติ) ---
        if (questionType !== 'matching_item') {
            html += `
                <div class="font-semibold mb-3">
                    <p>${q.onetNumber || questionIndex + 1}. ${fqFractionDisplay(q,q.instructions || q.questionText)}</p>
                    ${q.imageCode ? `<div class="my-4 flex justify-center">${q.imageCode}</div>` : ''}
                </div>
            `;
        }
        // -------------------------------------------------------------
        
        html += `<div class="space-y-2">`;
        
        // 1. Matching (Custom Dropdown)
        if (questionType === 'matching_item' && q.allResponses) {
             html += `
                <div class="flex flex-col sm:flex-row sm:items-center gap-4">
                    <div class="w-full sm:w-1/2 p-3 bg-blue-50 rounded border border-blue-100 font-semibold text-blue-800 flex items-start gap-3">
                        <span class="font-bold text-indigo-600 text-lg mt-[-2px]">${questionIndex + 1}.</span>
                        <span class="leading-snug">${fqFractionDisplay(q,q.stem)}</span>
                    </div>

                    <div class="w-full sm:w-1/2 relative custom-math-dropdown">
                        <input type="hidden" name="question${questionIndex}" id="input-${questionIndex}" required>
                        
                        <button type="button" 
                                class="w-full p-3 border border-gray-300 rounded-lg bg-white text-left flex justify-between items-center hover:border-indigo-500 focus:ring-2 focus:ring-indigo-200 transition-all"
                                onclick="window.toggleMathDropdown(${questionIndex})">
                            <span id="selected-text-${questionIndex}" class="truncate text-gray-500">-- เลือกคำตอบ --</span>
                            <i class="fas fa-chevron-down text-gray-400 text-sm"></i>
                        </button>

                        <div id="dropdown-list-${questionIndex}" 
                             class="hidden absolute top-full left-0 w-full mt-1 bg-white border border-gray-300 rounded-lg shadow-xl max-h-60 overflow-y-auto z-50">
                            ${q.allResponses.map((resp, optIndex) => `
                                <div class="p-3 border-b border-gray-100 hover:bg-indigo-50 cursor-pointer transition-colors text-sm"
                                     onclick="window.selectMathOption(${questionIndex}, ${optIndex})">
                                    ${fqFractionDisplay(q,resp)}
                                </div>
                            `).join('')}
                        </div>
                    </div>
                </div>
            `;
        
        // 2. True/False
        } else if (questionType === 'true_false') {
            html += `<div><input type="radio" id="q${questionIndex}_opt0" name="question${questionIndex}" value="true" class="mr-2 accent-indigo-600" ${q.onetNumber ? '' : 'required'}><label for="q${questionIndex}_opt0">ใช่</label></div>`;
            html += `<div><input type="radio" id="q${questionIndex}_opt1" name="question${questionIndex}" value="false" class="mr-2 accent-indigo-600" ${q.onetNumber ? '' : 'required'}><label for="q${questionIndex}_opt1">ไม่ใช่</label></div>`;

        // 3. Multiple Choice
        } else if (q.options && Array.isArray(q.options) && q.options.length > 0) {
            html += q.options.map((opt, i) => `
                <div>
                    <input type="radio" id="q${questionIndex}_opt${i}" name="question${questionIndex}" value="${i}" class="mr-2 accent-indigo-600" ${q.onetNumber ? '' : 'required'}>
                    <label for="q${questionIndex}_opt${i}">${fqFractionDisplay(q,opt)}</label>
                </div>
            `).join('');
            
        // 4. Short Answer
        } else {
            html += q.onetNumeric ? mkmMathField(`<input name="question${questionIndex}" type="text" inputmode="numeric" autocomplete="off" class="w-full p-3 border rounded-lg" placeholder="กรอกจำนวนเต็มไม่ติดลบ">`,true,true)+`<p class="text-xs text-gray-500 mt-1">คำตอบเป็นจำนวนเต็มไม่ติดลบ</p>` : mkmMathField(`<textarea name="question${questionIndex}" class="w-full p-2 border border-gray-300 rounded-lg" rows="3" required placeholder="พิมพ์คำตอบของคุณ..."></textarea>`,true,true);
        }

        html += `</div>`;

        if (confidenceScoringEnabled) {
            html += `<div class="mt-4 pt-3 border-t border-gray-200">`;
            if (confidenceMode === 'mandatory') {
                html += `
                    <p class="text-sm font-medium text-gray-700 mb-2">คุณมั่นใจในคำตอบข้อนี้แค่ไหน?:</p>
                    <input type="hidden" id="confidence-input-${questionIndex}" name="confidence${questionIndex}" value="">
                    <div class="flex gap-2">
                        <button type="button" class="flex-1 py-2 px-4 rounded-md text-sm font-semibold confidence-choice-btn confident" data-question-index="${questionIndex}" data-value="confident">
                            <i class="far fa-smile-beam mr-2"></i>มั่นใจ
                        </button>
                        <button type="button" class="flex-1 py-2 px-4 rounded-md text-sm font-semibold confidence-choice-btn not-confident" data-question-index="${questionIndex}" data-value="not_confident">
                            <i class="far fa-meh mr-2"></i>ไม่มั่นใจ
                        </button>
                    </div>
                `;
            } else {
                html += `
                    <input type="checkbox" id="confidence${questionIndex}" name="confidence${questionIndex}" class="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500">
                    <label for="confidence${questionIndex}" class="ml-2 text-sm font-medium text-gray-700 cursor-pointer">ฉันมั่นใจในคำตอบข้อนี้</label>
                `;
            }
            html += `</div>`;
        }

        html += `</div>`;
    });
    
    html += `<button type="submit" class="w-full mt-4 bg-purple-600 text-white py-3 px-4 rounded-lg font-semibold hover:bg-purple-700">
                 <i class="fas fa-check-circle mr-2"></i>ส่งคำตอบ
                </button>`;
    html += `</form>`;
    studentQuizArea.innerHTML = html;
    
    ;

    const quizForm = document.getElementById('quiz-form');
    if (quizForm) {
        quizForm.addEventListener('submit', handleSubmitQuiz);
        quizForm.addEventListener('click', (e) => {
            if (e.target.classList.contains('confidence-choice-btn')) {
                const btn = e.target;
                const index = btn.dataset.questionIndex;
                const value = btn.dataset.value;
                document.getElementById(`confidence-input-${index}`).value = value;
                const parent = btn.parentElement;
                parent.querySelectorAll('.confidence-choice-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
            }
        });
    }

    if (currentDisplayedQuiz.questions.some(q=>q.onetNumber)) onetTypeset(studentQuizArea);
    else if (window.MathJax) {
        setTimeout(() => {
            window.MathJax.typesetPromise([studentQuizArea]);
        }, 50);
    }
}

async function handleSubmitQuiz(event) {
    if(event) event.preventDefault();
    if(quizTimerInterval) clearInterval(quizTimerInterval);
    
    const form = document.getElementById('quiz-form');
    if (!form) return;
    
    // --- Logic ใหม่: ตรวจสอบก่อนส่ง ---
    const confidenceEnabled = currentDisplayedQuiz.settings?.isConfidenceScoringEnabled === true;
    const confidenceMode = currentDisplayedQuiz.settings?.confidenceMode || 'checkbox';

    if (confidenceEnabled && confidenceMode === 'mandatory') {
        let allConfidenceSelected = true;
        for (let i = 0; i < currentDisplayedQuiz.questions.length; i++) {
            const confidenceInput = form.querySelector(`#confidence-input-${i}`);
            if (!confidenceInput || confidenceInput.value === '') {
                allConfidenceSelected = false;
                break;
            }
        }
        if (!allConfidenceSelected) {
            showMessage("กรุณาเลือกระดับความมั่นใจให้ครบทุกข้อก่อนส่งคำตอบครับ");
            return; // หยุดการทำงาน
        }
    }
    // --- สิ้นสุด Logic ใหม่ ---
    
    const submitButton = form.querySelector('button[type="submit"]');
    const hasShortAnswer = currentDisplayedQuiz.questions.some(q => q.questionType === 'short_answer');

    if(submitButton) {
        submitButton.disabled = true;
        submitButton.innerHTML = hasShortAnswer 
            ? '<i class="fas fa-spinner fa-spin mr-2"></i>AI กำลังตรวจคำตอบ...'
            : '<i class="fas fa-spinner fa-spin mr-2"></i>กำลังส่งคำตอบ...';
    }
    
    const formData = new FormData(form);
    
    const userAnswers = currentDisplayedQuiz.questions.map((q, questionIndex) => {
        const answer = q.onetComplex ? q.onetComplex.statements.map((_,i)=>formData.get(`cx${questionIndex}_${i}`)||'—').join(' / ') : formData.get(`question${questionIndex}`);
        
        // แก้ไขการอ่านค่า wasConfident ให้รองรับทั้ง 2 โหมด
        let wasConfident;
        if (confidenceMode === 'mandatory') {
            wasConfident = formData.get(`confidence${questionIndex}`); // จะได้ 'confident' หรือ 'not_confident'
        } else {
            wasConfident = formData.get(`confidence${questionIndex}`) === 'on'; // จะได้ true หรือ false
        }
        
        // ... (ส่วนที่เหลือของฟังก์ชันเหมือนเดิม) ...
        let parsedAnswer = null;
        if (q.onetNumeric) {
            const numeric = thaiDigitsToArabic(String(answer ?? '')).trim();
            parsedAnswer = /^\d{1,15}$/.test(numeric) ? numeric : null;
            return { answer: parsedAnswer, wasConfident: wasConfident };
        }
        if (answer !== null && answer !== undefined) {
             const questionType = q.questionType || currentDisplayedQuiz.quizType;
            if (questionType === 'multiple_choice' || questionType === 'fill_in_the_blank') {
                parsedAnswer = parseInt(answer);
            } else {
                parsedAnswer = answer;
            }
        }
        return { answer: parsedAnswer, wasConfident: wasConfident };
    });
    
    ;
    const quizId = currentQuizData.id;
    const submissionRef = doc(db, `artifacts/${appId}/public/data/quizzes/${quizId}/submissions`, currentStudentName);
    const submissionSnap = await getDoc(submissionRef);
    const existingData = submissionSnap.exists() ? submissionSnap.data() : {};
    const previousAttempts = existingData.attempts || [];

    await processAndSubmitAnswers(userAnswers, previousAttempts);
}

async function processAndSubmitAnswers(userAnswers, previousAttempts) {
    // 1. เคลียร์สถานะหน้าจอและระบบป้องกัน
    if (typeof releaseWakeLock === 'function') releaseWakeLock();
    if (typeof stopDimTimer === 'function') stopDimTimer();
    
    try {
        if (document.fullscreenElement) {
            await document.exitFullscreen().catch(e => console.warn("Fullscreen exit ignored:", e));
        }
    } catch (e) {
        console.warn("Fullscreen exit failed (safe to ignore):", e);
    }
    
    isQuizActive = false;
    document.removeEventListener('fullscreenchange', handleFullscreenChange);
    document.removeEventListener('visibilitychange', handleVisibilityChange);

    // 2. เตรียมตัวแปรสำหรับคำนวณคะแนน
    let totalRawScore = 0; 
    let totalMaxScore = 0; 
    let totalPoints = 0;    
    
    const detailedAnswers = [];
    const questions = currentDisplayedQuiz.questions;
    const totalQuestionsCount = questions.length;
    
    let correctStreak = 0;
    let earnedBadges = [];

    // 3. เริ่มวนลูปตรวจคำตอบทีละข้อ
    for (let i = 0; i < questions.length; i++) {
        const q = questions[i];
        const userAnswerData = userAnswers[i];
        const userAnswer = userAnswerData ? userAnswerData.answer : null;
        const wasConfident = userAnswerData ? userAnswerData.wasConfident : null;
        
        const qType = q.questionType || currentDisplayedQuiz.quizType;
        const weight = (typeof getQuestionWeight === 'function') ? getQuestionWeight(currentDisplayedQuiz, q) : 1;
        
        totalMaxScore += weight; 

        let isCorrect = false;
        
        if (qType === 'short_answer' || qType === 'fill_in_no_choices') {
            isCorrect = await gradeShortAnswer(userAnswer, q);
        } else if (qType === 'true_false') {
            const correctBool = (q.correctAnswer === true || String(q.correctAnswer).toLowerCase() === 'true');
            const userBool = (userAnswer === 'true' || userAnswer === true);
            isCorrect = ([true, false, 'true', 'false'].includes(userAnswer) && userBool === correctBool);
        } else if (qType === 'matching_item') {
            isCorrect = fqMatchingCorrect(q,userAnswer);
        } else {
            isCorrect = (parseInt(userAnswer) === Number(q.correctAnswerIndex));
        }

        const rawScoreForQuestion = isCorrect ? weight : 0;
        totalRawScore += rawScoreForQuestion;

        let pointsForThisQuestion = 0;
        if (currentDisplayedQuiz.settings?.isConfidenceScoringEnabled) {
            if (isCorrect) {
                pointsForThisQuestion = (wasConfident === true || wasConfident === 'confident') ? weight * 2 : weight;
            } else {
                pointsForThisQuestion = (wasConfident === true || wasConfident === 'confident') ? -weight : 0;
            }
        } else {
            pointsForThisQuestion = rawScoreForQuestion;
        }
        
        totalPoints += pointsForThisQuestion;

        if (isCorrect) {
            correctStreak++;
            if (correctStreak === 3) earnedBadges.push(BADGES.ON_FIRE.id);
        } else {
            correctStreak = 0;
        }
        
        let answerText = null;
        if (q.options && (qType === 'multiple_choice' || qType === 'fill_in_with_choices') && userAnswer !== null) {
            answerText = q.options[userAnswer];
        } else {
            answerText = userAnswer;
        }

        detailedAnswers.push({
            questionId: q.id,
            answer: userAnswer, 
            answerText: answerText, 
            isCorrect: isCorrect,
            wasConfident: wasConfident,
            pointsAwarded: pointsForThisQuestion,
            originalQuestionText: q.stem || q.questionText,
            originalIndex: i 
        });
    }

    // 4. คำนวณเหรียญรางวัลและสถิติ
    const userDefinedPassingScore = currentDisplayedQuiz.settings?.passingScore;
    const passingThreshold = (userDefinedPassingScore !== undefined && userDefinedPassingScore !== null) 
                            ? userDefinedPassingScore 
                            : (totalMaxScore / 2);
    
    if (totalRawScore === totalMaxScore && totalMaxScore > 0 && !currentDisplayedQuiz.isRemedial) {
        earnedBadges.push(BADGES.PERFECT_SCORE.id);
    }
    
    const timerMode = currentDisplayedQuiz.settings?.timerMode;
    if (timerMode === 'whole_quiz' && typeof quizStartTime !== 'undefined' && quizStartTime) { 
        const timeTaken = (new Date() - quizStartTime) / 1000;
        const timeAllowed = currentDisplayedQuiz.settings.timerDuration * 60;
        if (totalRawScore >= passingThreshold && timeTaken < timeAllowed / 2) {
            earnedBadges.push(BADGES.QUICK_THINKER.id);
        }
    }

    if (previousAttempts.length === 0 && totalRawScore === totalMaxScore && totalMaxScore > 0) {
        earnedBadges.push(BADGES.FIRST_TRY_ACE.id);
    }
    if (previousAttempts.length > 0) {
        const firstAttemptScore = previousAttempts[0].score;
        if (firstAttemptScore < passingThreshold && totalRawScore >= passingThreshold) {
            const hasComebackBadge = previousAttempts.some(attempt => (attempt.badges || []).includes(BADGES.COMEBACK_KING.id));
            if (!hasComebackBadge) {
                earnedBadges.push(BADGES.COMEBACK_KING.id);
            }
        }
    }
    if (previousAttempts.length === 4) {
        earnedBadges.push(BADGES.PERSEVERANCE.id);
    }
    
    const displaySetting = currentDisplayedQuiz.settings.resultsDisplay;
    
    ;

    // เตรียมคะแนนจำนวนข้อถูก (Integer)
    const scoreCount = detailedAnswers.filter(a => a.isCorrect).length; 
    const totalQuestions = currentDisplayedQuiz.questions.length;

    // 5. บันทึกผลลง Firestore
    const quizId = currentQuizData.id;
    const submissionRef = doc(db, `artifacts/${appId}/public/data/quizzes/${quizId}/submissions`, currentStudentName);

    try {
        // 🔥 [ส่วนที่ปรับปรุง] อ่านข้อมูลเก่าเพื่อนับจำนวนครั้ง 🔥
        let currentSubmitCount = 0;
        let attemptsHistory = [...previousAttempts]; // เริ่มจากค่าที่ส่งเข้ามา

        // อ่านข้อมูลล่าสุดจาก DB เพื่อความชัวร์ (ป้องกันค่า previousAttempts ไม่อัปเดต)
        const docSnap = await getDoc(submissionRef);
        if (docSnap.exists()) {
            const data = docSnap.data();
            
            // 1. อ่านจำนวนครั้งเก่า
            if (typeof data.submitCount === 'number') {
                currentSubmitCount = data.submitCount;
            } else if (data.attempts && Array.isArray(data.attempts)) {
                // ถ้าไม่มี field submitCount ให้นับจาก array attempts
                currentSubmitCount = data.attempts.length;
            }
            
            // 2. อัปเดตประวัติเก่าให้ตรงกับ DB
            if (data.attempts) {
                attemptsHistory = [...data.attempts];
            }
        }

        // 3. บวกเพิ่ม 1 ทันทีที่กดส่ง (นี่คือเลขรอบปัจจุบัน)
        const newSubmitCount = currentSubmitCount + 1;
        // ----------------------------------------------------

        const newAttempt = {
            score: totalRawScore,
            correctCount: scoreCount,
            points: totalPoints,
            badges: Array.from(new Set(earnedBadges)),
            submittedAt: new Date().toISOString(),
            answers: detailedAnswers,
            attemptNumber: newSubmitCount // บันทึกเลขรอบลงในแต่ละครั้งด้วย
        };
        
        attemptsHistory.push(newAttempt);

        const firstScore = attemptsHistory.length === 1 ? totalRawScore : (attemptsHistory[0].score || 0);
        const bestScore = Math.max(...attemptsHistory.map(a => a.score));

        await setDoc(submissionRef, {
            studentName: currentStudentName,
            score: scoreCount,  
            totalQuestions: totalMaxScore, 
            totalQuestionsCount: totalQuestionsCount, 
            attempts: attemptsHistory,
            firstScore: firstScore,
            bestScore: bestScore,
            latestScore: totalRawScore,
            points: totalPoints, 
            latestSubmittedAt: newAttempt.submittedAt,
            detailedLastAttempt: detailedAnswers, 
            projectId: currentQuizData.projectId || "",
            
            // 🔥 บันทึกค่าใหม่ลงไป (Dashboard จะดึงตัวนี้ไปโชว์) 🔥
            submitCount: newSubmitCount 

        }, { merge: true });

        await updateStudentProfile(currentQuizData.projectId, currentStudentName);
        
        // =========================================================================
        // 🔥 ส่วน Logic แสดงผล (คงเดิมตามที่คุณต้องการ) 🔥
        // =========================================================================
        
        // 1. ถ้ากำลังทำข้อสอบซ่อมอยู่ -> ใช้หน้าแสดงผลเฉพาะของสอบซ่อม
        if (currentDisplayedQuiz.isRemedial) {
            handleRemedialResultDisplay(scoreCount, totalQuestions, detailedAnswers);
            return;
        }

        // 2. ถ้าเป็นข้อสอบปกติ
        const isRemedialEnabled = currentQuizData.settings?.enableRemedial;
        const isFailed = scoreCount < totalQuestions; // หรือใช้ passingThreshold ตามต้องการ

        // เงื่อนไข A: เปิดระบบซ่อม + สอบตก
        // -> ให้สร้างข้อสอบซ่อม + แสดงหน้า "รอประกาศผล/ลำดับที่ส่ง" (ไม่โชว์คะแนน)
        if (isRemedialEnabled && isFailed) {
             
             // สร้างข้อสอบซ่อมเงียบๆ
             await createRemedialQuizForStudent(currentQuizData, detailedAnswers, currentStudentName);
             
             // นับลำดับการส่ง
             const submissionsColl = collection(db, `artifacts/${appId}/public/data/quizzes/${quizId}/submissions`);
             const subSnapshot = await getDocs(submissionsColl);
             const rank = subSnapshot.size;

             // แสดงหน้าจอสีเขียว (ลำดับที่ส่ง)
             if (typeof displaySubmissionSuccess === 'function') {
                 displaySubmissionSuccess(rank);
             } else {
                 // Fallback
                 handleResultDisplay(displaySetting, scoreCount, totalPoints, earnedBadges, detailedAnswers, totalQuestions);
             }
        } 
        // เงื่อนไข B: ปิดระบบซ่อม หรือ สอบผ่าน
        // -> ให้แสดงผลตามที่ตั้งค่าไว้ (Show Results, Score, etc.)
        else {
             handleResultDisplay(displaySetting, scoreCount, totalPoints, earnedBadges, detailedAnswers, totalQuestions);
        }
        
    } catch (error) {
        console.error("Error saving submission:", error);
        showMessage("เกิดข้อผิดพลาดในการบันทึกคำตอบของคุณ: " + error.message);
    }
}

function getQuestionWeight(quizData, questionType) {
    if (typeof questionType === 'object' && questionType !== null) {
        if (questionType.onetComplex) return Number(quizData.settings?.typeScoring?.cx ?? questionType.onetComplex.points ?? 12);
        questionType = questionType.questionType || quizData.quizType;
    }
    const typeScoring = quizData.settings?.typeScoring || { mcq: 1, sa: 1, tf: 1 };
    
    // แปลงค่าเป็น Float เพื่อความชัวร์ (กรณีรับมาเป็น String)
    const getVal = (val) => {
        const num = parseFloat(val);
        return isNaN(num) ? 1 : num;
    };

    if (questionType === 'short_answer' || questionType === 'fill_in_no_choices') {
        return getVal(typeScoring.sa);
    } else if (questionType === 'true_false') {
        return getVal(typeScoring.tf);
    } else {
        // multiple_choice, matching, etc.
        return getVal(typeScoring.mcq);
    }
}

async function updateStudentProfile(projectId, studentName) {
    const profileRef = doc(db, `artifacts/${appId}/public/data/projects/${projectId}/studentProfiles`, studentName);

    try {
        // ดึงข้อมูล Quiz ทั้งหมดใน Project (ยอมเสีย Read ตรงนี้เพื่อให้ข้อมูลแม่นยำเวลาสั่ง Recalculate)
        const quizzesQuery = query(
            collection(db, `artifacts/${appId}/public/data/quizzes`),
            where("projectId", "==", projectId)
        );
        const quizzesSnapshot = await getDocs(quizzesQuery);
        const quizIds = quizzesSnapshot.docs.map(doc => doc.id);

        let calculatedTotalPoints = 0;
        const finalBadgesCount = {};

        // ใช้ Promise.all เพื่อดึงข้อมูลพร้อมกัน (เร็วกว่า แต่เสีย Read เท่าเดิม)
        const submissionPromises = quizIds.map(quizId => 
            getDoc(doc(db, `artifacts/${appId}/public/data/quizzes/${quizId}/submissions`, studentName))
        );
        
        const submissionSnaps = await Promise.all(submissionPromises);

        submissionSnaps.forEach(docSnap => {
            if (docSnap.exists()) {
                const data = docSnap.data();
                // ใช้ Points ที่ดีที่สุดของแต่ละ Quiz มารวมกัน
                calculatedTotalPoints += (data.points || 0);

                // นับ Badge
                if (data.attempts) {
                    data.attempts.forEach(attempt => {
                        if (attempt.badges) {
                            attempt.badges.forEach(b => {
                                // นับเฉพาะ Badge ที่ได้จริงๆ ไม่ใช่นับซ้ำซ้อน (อันนี้ Logic เดิมของคุณอาจจะนับซ้ำ)
                                // แต่เพื่อความง่าย เราจะนับรวมไปก่อนตาม Logic เดิม
                            });
                        }
                    });
                    
                    // *หมายเหตุ: Logic การนับ Badge แบบละเอียดอาจซับซ้อน 
                    // ในที่นี้เราเน้นแก้เรื่อง Total Points ให้ถูกต้องที่สุดก่อน
                }
            }
        });
        
        // บันทึกทับลงไปเลย
        await setDoc(profileRef, {
            studentName: studentName,
            totalPoints: calculatedTotalPoints,
            // badgesCount: ... (ถ้าต้องการคำนวณ Badge ใหม่ต้องเขียน Logic วนลูปละเอียดกว่านี้)
        }, { merge: true });

    } catch (error) {
        console.error("Profile recalculation error:", error);
    }
}

function handleResultDisplay(displaySetting, score, points, earnedBadges, detailedAnswers, totalQuestions) {
    if (displaySetting === 'manual_release') {
        displaySubmissionConfirmation();
        return;
    }

    const passingScore = currentDisplayedQuiz.settings?.passingScore ?? Math.floor(totalQuestions / 2);
    const isAdaptive = currentDisplayedQuiz.settings?.isAdaptive ?? false;
    const loopUntilPassEnabled = currentDisplayedQuiz.settings?.loopUntilPass === true;
    const didFail = score < passingScore;
    
    // --- [ ส่วนที่แก้ไข ] ---
    // 1. ตรวจสอบก่อนว่า displaySetting เป็นรูปแบบใหม่หรือไม่
    const isNewDisplayMode = displaySetting === 'half_mark_status' || displaySetting === 'perfect_score_status';
    
    // 2. เพิ่มเงื่อนไข !isNewDisplayMode เข้าไป เพื่อไม่ให้โหมดวนลูปทำงานกับรูปแบบใหม่
    if (loopUntilPassEnabled && didFail && !isNewDisplayMode) {
    // --- [ สิ้นสุดการแก้ไข ] ---
        if (displaySetting === 'show_results_and_answers') {
            displayResultsWithAnswers(score, points, earnedBadges, detailedAnswers, totalQuestions, true);
        } else {
            displayLoopScreen(score, totalQuestions, displaySetting);
        }
        return;
    }

    if (isAdaptive && didFail) {
        startAdaptiveFlow(detailedAnswers, score, totalQuestions);
        return;
    }

    // ส่วน switch case ที่เหลือทำงานเหมือนเดิม
    switch (displaySetting) {
        case 'show_results_and_answers':
            displayResultsWithAnswers(score, points, earnedBadges, detailedAnswers, totalQuestions);
            break;
        case 'show_results_only':
            displayResultsScoreOnly(score, points, earnedBadges, totalQuestions);
            break;
        case 'show_pass_fail_only':
            displayPassFailOnly(score, totalQuestions);
            break;
        case 'half_mark_status':
            displayHalfMarkResult(score, totalQuestions);
            break;
        case 'perfect_score_status':
            displayPerfectScoreResult(score, totalQuestions);
            break;
        default:
            displaySubmissionConfirmation();
            break;
    }
}

function displayPassFailOnly(score, totalQuestions) {
    const passingScore = currentDisplayedQuiz.settings?.passingScore ?? -1;
    const isRemedialQuiz = currentDisplayedQuiz.isRemedial === true;
    let passFailHTML = '';
    let isPass = false;

    if (isRemedialQuiz || passingScore !== -1) {
        isPass = isRemedialQuiz ? (score === totalQuestions) : (score >= passingScore);
        const resultClass = isPass ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800';
        const resultText = isPass ? 'ผ่าน' : 'ไม่ผ่าน';
        passFailHTML = `<div class="my-4"><span class="text-4xl font-bold px-6 py-2 rounded-full inline-block ${resultClass}">${resultText}</span></div>`;
    } else {
        passFailHTML = `<p class="mt-4 text-gray-600">(ไม่ได้ตั้งค่าเกณฑ์ผ่านสำหรับแบบทดสอบนี้)</p>`;
    }

    let resultHTML = `
        <div class="text-center p-8 bg-indigo-100 rounded-lg">
            <i class="fas fa-award text-5xl text-indigo-500 mb-4"></i>
            <p class="text-gray-600 mb-2">ผู้เข้าสอบ: <span class="font-semibold text-indigo-800">${currentStudentName}</span></p>
            <h3 class="text-2xl font-bold text-indigo-800 mb-2">ส่งคำตอบเรียบร้อยแล้ว</h3>
            <p class="text-gray-700 mb-2">ผลการทดสอบของคุณคือ:</p>
            ${passFailHTML}
        </div>
    `;
    studentResultArea.innerHTML = resultHTML;
    studentResultArea.classList.remove('hidden');
    studentQuizArea.classList.add('hidden');
    
    setupResultScreenBackButton({ showRankings: true, showImproveButton: !isPass });
}

function setupResultScreenBackButton(options) {
    // กำหนดค่าเริ่มต้น
    const config = {
        isLooping: false,
        score: 0,
        totalQuestions: 1,
        showRankings: true, // แสดงปุ่มอันดับเป็นค่าเริ่มต้น
        showImproveButton: undefined, // undefined หมายถึงให้ตัดสินใจจาก score
        ...options 
    };

    if (config.isLooping) {
        const buttonHTML = `
            <div class="mt-6 pt-6 border-t flex items-center justify-center gap-4 w-full max-w-md mx-auto">
                <button id="retake-quiz-loop-btn" class="w-full bg-red-600 text-white py-3 px-4 rounded-lg font-semibold hover:bg-red-700 flex items-center justify-center gap-2 transition-transform hover:scale-105 whitespace-nowrap">
                    <i class="fas fa-redo-alt mr-2"></i>ทำแบบทดสอบอีกครั้ง
                </button>
            </div>
        `;
        studentResultArea.insertAdjacentHTML('beforeend', buttonHTML);
        document.getElementById('retake-quiz-loop-btn').addEventListener('click', () => {
            studentResultArea.classList.add('hidden');
            quizStartTime = new Date();
            displayQuizForStudent(currentQuizData);
        });
        return;
    }

    const backButtonId = 'back-from-results-btn';
    const isTesting = false;
    const backButtonText = isTesting ? '<i class="fas fa-arrow-left mr-2"></i>กลับไปหน้าจัดการ' : '<i class="fas fa-home mr-2"></i>กลับหน้าแรก';
    
    let buttonsHTML = '';

    // เงื่อนไข: แสดงปุ่ม "ดูอันดับ"
    if (config.showRankings) {
        buttonsHTML += `<button id="view-rankings-btn" class="w-full sm:w-auto flex-1 bg-yellow-500 text-white py-3 px-4 rounded-lg font-semibold hover:bg-yellow-600 flex items-center justify-center gap-2 whitespace-nowrap"><i class="fas fa-trophy"></i>ดูอันดับ</button>`;
    }

    // เงื่อนไข: แสดงปุ่ม "ปรับปรุงคะแนน"
    let shouldShowImprove = config.showImproveButton;
    if (shouldShowImprove === undefined) {
        shouldShowImprove = config.score < config.totalQuestions;
    }

    if (shouldShowImprove) {
         buttonsHTML += `<button id="retake-for-improvement-btn" class="w-full sm:w-auto flex-1 bg-orange-500 text-white py-3 px-4 rounded-lg font-semibold hover:bg-orange-600 flex items-center justify-center gap-2 whitespace-nowrap"><i class="fas fa-redo-alt"></i>ปรับปรุงคะแนน</button>`;
    }
    
    // ปุ่ม "กลับ" (มีเสมอ)
    buttonsHTML += `<button id="${backButtonId}" class="w-full sm:w-auto flex-1 bg-blue-600 text-white py-3 px-4 rounded-lg font-semibold hover:bg-blue-700 flex items-center justify-center gap-2 whitespace-nowrap">${backButtonText}</button>`;

    const finalContainerHTML = `<div class="mt-6 pt-6 border-t flex flex-col sm:flex-row items-center justify-center gap-4 w-full max-w-lg mx-auto">${buttonsHTML}</div>`;
    studentResultArea.insertAdjacentHTML('beforeend', finalContainerHTML);

    // เพิ่ม Event Listeners
    studentResultArea.querySelector('#view-rankings-btn')?.addEventListener('click', handleShowStudentRankings);
    
    const retakeBtn = studentResultArea.querySelector('#retake-for-improvement-btn');
    if (retakeBtn) {
         retakeBtn.addEventListener('click', () => {
            studentResultArea.classList.add('hidden');
            quizStartTime = new Date();
            displayQuizForStudent(currentQuizData);
        });
    }

    document.getElementById(backButtonId).addEventListener('click', () => {
        if (isTesting) {
            (currentMode='student');
            studentView.classList.add('hidden');
            adminView?.classList.remove('hidden');
            showView('project-detail');
        } else {
            showView('student');
            document.getElementById('quiz-id-input').value = '';
        }
    });
}

function displayResultsWithAnswers(score, points, earnedBadges, detailedAnswers, totalQuestions, isLooping = false) {
    const percentage = totalQuestions > 0 ? (score / totalQuestions) * 100 : 0;
    const passingScore = currentDisplayedQuiz.settings?.passingScore ?? -1;
    const isRemedialQuiz = currentDisplayedQuiz.isRemedial === true;
    let passFailHTML = '';

    if (isRemedialQuiz || passingScore !== -1) {
        let isPass = isRemedialQuiz ? (score === totalQuestions) : (score >= passingScore);
        const resultClass = isPass ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800';
        const resultText = isPass ? 'ผ่าน' : 'ไม่ผ่าน';
        passFailHTML = `<p class="text-2xl font-bold mt-2 px-4 py-1 rounded-full inline-block ${resultClass}">${resultText}</p>`;
    }
    
    let resultHTML = `
        <div class="text-center p-6 bg-indigo-100 rounded-lg mb-6">
            <p class="text-gray-600 mb-2">ผู้เข้าสอบ: <span class="font-semibold text-indigo-800">${currentStudentName}</span></p>
            <h3 class="text-2xl font-bold text-purple-700 mb-2">ผลการทดสอบ</h3>
            <p class="text-4xl font-bold my-2">${score} <span class="text-xl font-normal text-gray-600">/ ${totalQuestions}</span></p>
            ${passFailHTML}
            <p class="text-lg font-semibold text-blue-600 mt-2">+${points} Points</p>
            <p class="text-md">คุณได้คะแนน ${percentage.toFixed(0)}%</p>
            <div id="earned-badges-container" class="mt-4 flex justify-center gap-4 flex-wrap"></div>
        </div>
        <h4 class="text-xl font-bold mb-4">ทบทวนคำตอบ</h4>
    `;
    
    currentDisplayedQuiz.questions.forEach((q, index) => {
        const detailedAnswer = detailedAnswers[index];
        const userAnswer = detailedAnswer.answer;
        const isCorrect = detailedAnswer.isCorrect;
        const questionType = q.questionType || currentDisplayedQuiz.quizType;

        if(q.onetComplex){resultHTML+=onetComplexHTML(q,currentDisplayedQuiz,'review'+index,true,userAnswer??'')+`<p class="mb-4 font-bold ${isCorrect?'text-green-700':'text-red-700'}">${isCorrect?getQuestionWeight(currentDisplayedQuiz,q):0} / ${getQuestionWeight(currentDisplayedQuiz,q)} คะแนน</p>`;return;}
        resultHTML += `<div class="mb-4 p-4 border rounded-lg ${isCorrect ? 'border-green-300 bg-green-50' : 'border-red-300 bg-red-50'}"><p class="font-semibold">${q.onetNumber || index + 1}. ${fqFractionDisplay(q,q.stem || q.questionText)}</p>${q.onetNumber && q.imageCode ? `<div class="my-2 flex justify-center">${q.imageCode}</div>` : ''}<div class="mt-3 space-y-2 text-sm">`;
        
        switch(questionType) {
            case 'matching_item':
                const userResponseText = userAnswer || 'ไม่ได้ตอบ';
                const correctResponseText = q.correctResponse;
                resultHTML += `<p><strong>คำตอบของคุณ:</strong> <span class="${!isCorrect ? 'line-through text-red-700' : ''}">${fqFractionDisplay(q,userResponseText)}</span></p>`;
                if (!isCorrect) { resultHTML += `<p class="text-green-700"><strong>คำตอบที่ถูกต้อง:</strong> ${fqFractionDisplay(q,correctResponseText)}</p>`; }
                break;
            
            // === [แก้ไข] เพิ่มเคส fill_in_no_choices ให้แสดงผลแบบเติมคำ ===
            case 'fill_in_no_choices':
            case 'short_answer':
                resultHTML += `<p><strong>คำตอบของคุณ:</strong> ${fqFractionDisplay(q,userAnswer || 'ไม่ได้ตอบ')}</p>`;
                resultHTML += `<p class="text-green-700"><strong>คำตอบที่เหมาะสม:</strong> ${fqFractionDisplay(q,q.idealAnswer)}</p>`;
                break;
            
            case 'true_false':
                resultHTML += `<p class="${q.correctAnswer === true ? 'font-bold text-green-700' : ''} ${userAnswer === 'true' && !isCorrect ? 'line-through text-red-700' : ''}">ใช่</p>`;
                resultHTML += `<p class="${q.correctAnswer === false ? 'font-bold text-green-700' : ''} ${userAnswer === 'false' && !isCorrect ? 'line-through text-red-700' : ''}">ไม่ใช่</p>`;
                break;
            
            case 'multiple_choice':
            case 'fill_in_with_choices':
            default:
                if (q.options && Array.isArray(q.options)) {
                    resultHTML += q.options.map((opt, i) => {
                        let style = ''; let icon = '';
                        if (i === Number(q.correctAnswerIndex)) { style = 'font-bold text-green-700'; icon = '<i class="fas fa-check-circle mr-2 text-green-600"></i>';
                        } else if (i === userAnswer) { style = 'font-bold text-red-700 line-through'; icon = '<i class="fas fa-times-circle mr-2 text-red-600"></i>'; }
                        return `<div class="${style}">${icon}${fqFractionDisplay(q,opt)}</div>`; }).join('');
                } else {
                    // Fallback กรณีข้อมูลผิดพลาด (เช่น type ผิด และไม่มี options)
                    resultHTML += `<p><strong>คำตอบของคุณ:</strong> ${userAnswer || 'ไม่ได้ตอบ'}</p>`;
                    if (!isCorrect) resultHTML += `<p class="text-green-700"><strong>(ไม่มีข้อมูลตัวเลือก)</strong></p>`;
                }
                break;
        }
        
        if (!isCorrect) {
            const practiceTopic = q.stem || q.questionText;
            resultHTML += `<div class="mt-3 text-right"><button class="practice-topic-btn bg-yellow-500 text-white text-xs font-semibold py-1 px-3 rounded-md hover:bg-yellow-600 flex items-center gap-1 ml-auto" data-topic="${escape(practiceTopic)}"><i class="fas fa-pencil-alt"></i> ฝึกฝนเรื่องนี้เพิ่มเติม</button></div>`;
        }
        resultHTML += `</div>`;
		resultHTML += `</div>`;
    });
   
    studentResultArea.innerHTML = resultHTML;
    renderEarnedBadges(earnedBadges, 'earned-badges-container');
    studentResultArea.classList.remove('hidden');
    studentQuizArea.classList.add('hidden');
    
    setupResultScreenBackButton({ isLooping, score, totalQuestions, showRankings: true });
    
    if (window.MathJax) window.MathJax.typesetPromise([studentResultArea]);
}

function displayResultsScoreOnly(score, points, earnedBadges, totalQuestions) {
    const percentage = totalQuestions > 0 ? (score / totalQuestions) * 100 : 0;
    const passingScore = currentDisplayedQuiz.settings?.passingScore ?? -1;
    const isRemedialQuiz = currentDisplayedQuiz.isRemedial === true;
    let passFailHTML = '';

    if (isRemedialQuiz || passingScore !== -1) {
        let isPass = isRemedialQuiz ? (score === totalQuestions) : (score >= passingScore);
        const resultClass = isPass ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800';
        const resultText = isPass ? 'ผ่าน' : 'ไม่ผ่าน';
        passFailHTML = `<p class="text-2xl font-bold mt-2 px-4 py-1 rounded-full inline-block ${resultClass}">${resultText}</p>`;
    }
    
    let resultHTML = `
        <div class="text-center p-8 bg-indigo-100 rounded-lg">
            <i class="fas fa-award text-5xl text-indigo-500 mb-4"></i>
            <p class="text-gray-600 mb-2">ผู้เข้าสอบ: <span class="font-semibold text-indigo-800">${currentStudentName}</span></p>
            <h3 class="text-2xl font-bold text-indigo-800 mb-2">ส่งคำตอบเรียบร้อยแล้ว</h3>
            <p class="text-gray-700 mb-2">นี่คือคะแนนของคุณ:</p>
            <p class="text-5xl font-bold my-2">${score} <span class="text-2xl font-normal text-gray-600">/ ${totalQuestions}</span></p>
            ${passFailHTML}
            <p class="text-lg font-semibold text-blue-600 mt-2">+${points} Points</p>
            <p class="text-xl">คิดเป็น ${percentage.toFixed(0)}%</p>
            <div id="earned-badges-container" class="mt-4 flex justify-center gap-4 flex-wrap"></div>
        </div>
    `;
    studentResultArea.innerHTML = resultHTML;
    renderEarnedBadges(earnedBadges, 'earned-badges-container');
    studentResultArea.classList.remove('hidden');
    studentQuizArea.classList.add('hidden');
    
    setupResultScreenBackButton({ score, totalQuestions, showRankings: true });
}

function displaySubmissionConfirmation() {
    let resultHTML = `
        <div class="text-center p-8 bg-green-100 rounded-lg">
            <i class="fas fa-check-circle text-5xl text-green-500 mb-4"></i>
            <p class="text-gray-600 mb-2">ผู้เข้าสอบ: <span class="font-semibold text-green-800">${currentStudentName}</span></p>
            <h3 class="text-2xl font-bold text-green-800 mb-2">ส่งคำตอบเรียบร้อยแล้ว</h3>
            <p class="text-gray-600">ผู้ควบคุมจะแจ้งผลคะแนนให้ทราบภายหลัง</p>

            <div class="mt-6 pt-6 border-t flex justify-center">
                <button id="back-to-home-manual-release" class="bg-blue-600 text-white py-3 px-6 rounded-lg font-semibold hover:bg-blue-700 flex items-center justify-center gap-2">
                    <i class="fas fa-home mr-2"></i>กลับไปหน้าแรก
                </button>
            </div>
        </div>
    `;
    studentResultArea.innerHTML = resultHTML;
    studentResultArea.classList.remove('hidden');
    studentQuizArea.classList.add('hidden');

    // เพิ่ม Event Listener ให้กับปุ่มที่สร้างขึ้นใหม่
    document.getElementById('back-to-home-manual-release').addEventListener('click', () => {
        showView('student');
        document.getElementById('quiz-id-input').value = '';
    });
}

function renderEarnedBadges(badgeIds, containerId) {
            const container = document.getElementById(containerId);
            if (!container || !badgeIds || badgeIds.length === 0) return;

            let badgesHTML = '';
            badgeIds.forEach((badgeId, index) => {
                const badgeInfo = Object.values(BADGES).find(b => b.id === badgeId);
                if (badgeInfo) {
                    badgesHTML += `
                        <div class="badge-icon text-center p-2 bg-white rounded-lg shadow" style="animation-delay: ${index * 0.2}s;" title="${badgeInfo.description}">
                            <i class="fas ${badgeInfo.icon} text-3xl"></i>
                            <p class="text-xs font-semibold mt-1">${badgeInfo.name}</p>
                        </div>
                    `;
                }
            });
            container.innerHTML = badgesHTML;
        }

function startWholeQuizTimer(durationInMinutes) {
            const timerContainer = document.getElementById('timer-container');
            if (!timerContainer) return;

            const endTime = Date.now() + durationInMinutes * 60 * 1000;
            timerContainer.innerHTML = `
                <div class="flex justify-between items-center bg-gray-100 p-2 rounded-lg">
                    <span class="font-semibold text-indigo-700">เวลาที่เหลือ:</span>
                    <span id="countdown-display" class="font-bold text-lg text-red-600">--:--</span>
                </div>
            `;
            const countdownDisplay = document.getElementById('countdown-display');

            quizTimerInterval = setInterval(() => {
                const remaining = endTime - Date.now();
                if (remaining <= 0) {
                    clearInterval(quizTimerInterval);
                    countdownDisplay.textContent = "00:00";
                    showMessage("หมดเวลา! กำลังส่งคำตอบ...");
                    handleSubmitQuiz(null); // Auto-submit
                } else {
                    const minutes = Math.floor((remaining / 1000 / 60) % 60).toString().padStart(2, '0');
                    const seconds = Math.floor((remaining / 1000) % 60).toString().padStart(2, '0');
                    countdownDisplay.textContent = `${minutes}:${seconds}`;
                }
            }, 1000);
        }

function renderPerQuestionView() {
    if (perQuestionTimerInterval) clearInterval(perQuestionTimerInterval);
    
    const q = currentDisplayedQuiz.questions[currentQuestionIndex];
    const questionType = q.questionType || currentDisplayedQuiz.quizType;
    // --- เพิ่มส่วนนี้: ตรวจสอบว่าเปิดใช้งานโหมดความมั่นใจหรือไม่ ---
    const confidenceScoringEnabled = currentDisplayedQuiz.settings?.isConfidenceScoringEnabled === true;

    // 1. สร้างโครงสร้างหลักของหน้าจอ
    let html = `
        <div class="flex justify-between items-center mb-2">
            <p class="text-sm text-gray-500">คำถามที่ ${currentQuestionIndex + 1} จาก ${currentDisplayedQuiz.questions.length}</p>
            ${''}
        </div>
        <h3 class="text-xl font-bold mb-2 text-center">แบบทดสอบ: ${currentDisplayedQuiz.topic}</h3>
        
        <div id="per-question-timer-container" class="mb-4"></div>

        <div class="mb-6 p-4 border rounded-lg bg-gray-50">
            <div class="font-semibold mb-3" id="per-question-text">
            </div>
            <div class="space-y-2" id="per-question-options">
            </div>
        </div>
    `;
    studentQuizArea.innerHTML = html;

    // 2. เตรียม HTML สำหรับคำถามและตัวเลือก
    let questionTextHTML = fqFractionDisplay(q,q.stem || q.questionText);
    if (q.imageCode) {
        questionTextHTML += `<div class="my-4 flex justify-center">${q.imageCode}</div>`;
    }
    
    let optionsHTML = '';
    switch(questionType) {
        case 'short_answer':
        case 'fill_in_no_choices':
            optionsHTML = `${mkmMathField(`<textarea name="question_single" class="w-full p-2 border border-gray-300 rounded-lg" rows="3" required></textarea>`,false,true)}`;
            break;
        case 'true_false':
            optionsHTML = `<div><input type="radio" id="q_single_opt0" name="question_single" value="true" class="mr-2 accent-indigo-600" required><label for="q_single_opt0">ใช่</label></div>
                         <div><input type="radio" id="q_single_opt1" name="question_single" value="false" class="mr-2 accent-indigo-600" required><label for="q_single_opt1">ไม่ใช่</label></div>`;
            break;
        case 'matching_item':
             optionsHTML = fqFractionRadioChoices(q,"question_single") ?? `<select name="question_single" class="w-full p-2 border border-gray-300 rounded-lg" required>
                                <option value="">-- เลือกคำตอบ --</option>
                                ${(q.allResponses || []).map(resp => `<option value="${resp}">${resp}</option>`).join('')}
                            </select>`;
            break;
        default:
            if(q.options) {
                optionsHTML = q.options.map((opt, i) => `<div><input type="radio" id="q_single_opt${i}" name="question_single" value="${i}" class="mr-2 accent-indigo-600" required><label for="q_single_opt${i}">${fqFractionDisplay(q,opt)}</label></div>`).join('');
            }
            break;
    }

    // 3. นำ HTML ของคำถามและตัวเลือกไปใส่ในหน้า
    document.getElementById('per-question-text').innerHTML = questionTextHTML;
    document.getElementById('per-question-options').innerHTML = optionsHTML;

const confidenceEnabled = currentDisplayedQuiz.settings?.isConfidenceScoringEnabled === true;
const confidenceMode = currentDisplayedQuiz.settings?.confidenceMode || 'checkbox';

// ▼▼▼ จุดที่แก้ไข: เพิ่มเงื่อนไข `&& confidenceMode === 'checkbox'` เข้าไป ▼▼▼
if (confidenceEnabled && confidenceMode === 'checkbox') {
    // เงื่อนไขใหม่นี้จะทำให้ Checkbox แสดงผล "เฉพาะเมื่อ" เลือกโหมด checkbox เท่านั้น
    const confidenceHTML = `
        <div class="mt-4 pt-3 border-t border-gray-200">
            <input type="checkbox" id="confidence_single" name="confidence_single" class="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500">
            <label for="confidence_single" class="ml-2 text-sm font-medium text-gray-700 cursor-pointer">ฉันมั่นใจในคำตอบข้อนี้</label>
        </div>
    `;
    studentQuizArea.querySelector('.mb-6.p-4').insertAdjacentHTML('beforeend', confidenceHTML);
}

    // 4. เพิ่มปุ่ม "ถัดไป" และเริ่ม Timer
    studentQuizArea.insertAdjacentHTML('beforeend', `
        <button id="next-question-timed-btn" class="w-full mt-4 bg-indigo-600 text-white py-3 px-4 rounded-lg font-semibold hover:bg-indigo-700">
            <i class="fas fa-arrow-right mr-2"></i>
            ${currentQuestionIndex === currentDisplayedQuiz.questions.length - 1 ? 'ส่งคำตอบ' : 'คำถามถัดไป'}
        </button>
    `);

    ;
    document.getElementById('next-question-timed-btn').addEventListener('click', () => handleNextQuestionInTimedMode(false));
    if (window.MathJax) window.MathJax.typesetPromise([studentQuizArea]);
    if (currentDisplayedQuiz.settings?.timerMode === 'per_question') {
        startPerQuestionTimer();
    }
}

function startPerQuestionTimer() {
            const durationInSeconds = currentDisplayedQuiz.settings.timerDuration;
            const timerContainer = document.getElementById('per-question-timer-container');
            if (!timerContainer) return;

            let remainingTime = durationInSeconds;
            timerContainer.innerHTML = `
                <div id="timer-bar-container" class="w-full bg-gray-200 rounded-full h-2.5">
                    <div id="timer-bar" class="bg-indigo-600 h-2.5 rounded-full" style="width: 100%"></div>
                </div>
                <p class="text-center text-sm text-gray-600 mt-1">เหลือเวลา <span id="per-q-countdown">${remainingTime}</span> วินาที</p>
            `;
            const timerBar = document.getElementById('timer-bar');
            const countdownDisplay = document.getElementById('per-q-countdown');

            perQuestionTimerInterval = setInterval(() => {
                remainingTime--;
                const percentage = (remainingTime / durationInSeconds) * 100;
                timerBar.style.width = `${percentage}%`;
                countdownDisplay.textContent = remainingTime;

                if (remainingTime <= 0) {
                    clearInterval(perQuestionTimerInterval);
                    showMessage("หมดเวลาสำหรับข้อนี้!");
                    handleNextQuestionInTimedMode(true); // Auto-advance, true means skipped
                }
            }, 1000);
        }

function handleNextQuestionInTimedMode(wasSkipped = false) {
    if (perQuestionTimerInterval) clearInterval(perQuestionTimerInterval);

    let selectedAnswer = null;
    let wasConfident = false; // ค่าเริ่มต้น

    if (!wasSkipped) {
        // --- ส่วนดึงข้อมูลจากฟอร์ม (เหมือนเดิม) ---
        const currentQuestion = currentDisplayedQuiz.questions[currentQuestionIndex];
        const questionType = currentQuestion.questionType || currentDisplayedQuiz.quizType;
        if (questionType === 'short_answer' || questionType === 'fill_in_no_choices') {
            selectedAnswer = document.querySelector('textarea[name="question_single"]')?.value.trim() ?? "";
        } else if (questionType === 'matching_item') {
            selectedAnswer = document.querySelector('select[name="question_single"], input[name="question_single"]:checked')?.value ?? "";
        } else {
            const checkedRadio = document.querySelector('input[name="question_single"]:checked');
            if (checkedRadio) {
                selectedAnswer = checkedRadio.value;
            }
        }
        if (selectedAnswer === null || selectedAnswer === "") {
            showMessage("กรุณาเลือกคำตอบก่อนกดปุ่มถัดไปครับ");
            startPerQuestionTimer();
            return;
        }

        // --- ส่วน Logic ใหม่ที่เพิ่มเข้ามา ---
        const confidenceEnabled = currentDisplayedQuiz.settings?.isConfidenceScoringEnabled === true;
        const confidenceMode = currentDisplayedQuiz.settings?.confidenceMode || 'checkbox';

        // **เงื่อนไขสำคัญ:** ถ้าเปิดใช้งาน และเป็นโหมดบังคับเลือก
if (confidenceEnabled && confidenceMode === 'mandatory') {
            // [แก้ไข] บอก Modal ว่านี่คือโหมดจับเวลารายข้อ
            document.getElementById('confidence-modal').dataset.currentMode = 'timed';
            
            // 1. "พัก" คำตอบไว้ใน hidden input
            document.getElementById('selected-answer-index-hidden').value = selectedAnswer;
            // 2. แสดง Modal
            document.getElementById('confidence-modal').classList.remove('hidden');
            // 3. หยุดการทำงานของฟังก์ชันนี้ทันที! (รอให้ผู้ใช้คลิกปุ่มใน Modal)
            return;
        }
        
        // ถ้าเป็นโหมด Checkbox (ของเดิม) ให้ดึงค่าตามปกติ
        const confidenceCheckbox = document.getElementById('confidence_single');
        if (confidenceCheckbox) {
            wasConfident = confidenceCheckbox.checked;
        }
        // --- สิ้นสุด Logic ใหม่ ---
    }
    
    // สร้าง object คำตอบ
    const answerData = { 
        answer: selectedAnswer, 
        wasConfident: wasConfident 
    };

    // เรียกใช้ฟังก์ชันใหม่เพื่อไปข้อต่อไป
    proceedToNextQuestion(answerData);
}

async function finalizePerQuestionQuiz() {
            const hasShortAnswer = currentDisplayedQuiz.questions.some(q => q.questionType === 'short_answer');
            if (hasShortAnswer) {
                showMessage("สิ้นสุดการทำแบบทดสอบ AI กำลังตรวจคำตอบอัตนัย...");
            } else {
                showMessage("สิ้นสุดการทำแบบทดสอบ กำลังส่งคำตอบ...");
            }
            // --- เพิ่มโค้ดส่วนนี้เข้าไป ---
const quizId = currentQuizData.id;
const submissionRef = doc(db, `artifacts/${appId}/public/data/quizzes/${quizId}/submissions`, currentStudentName);
const submissionSnap = await getDoc(submissionRef);
const existingData = submissionSnap.exists() ? submissionSnap.data() : {};
const previousAttempts = existingData.attempts || [];

// --- แก้ไขบรรทัดเดิมให้เป็นแบบนี้ ---
await processAndSubmitAnswers(studentAnswersPerQuestion, previousAttempts);
        }

async function callAnalysisApi(prompt,schema){const endpoint=window.MKMStudentAIEndpoint;if(!endpoint)throw Error('ระบบ AI สำหรับผู้เล่นยังไม่ได้ตั้งค่า');const token=await auth?.currentUser?.getIdToken();const r=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify({prompt,schema})});if(!r.ok)throw Error('บริการ AI ไม่พร้อม');return await r.json();}

let cachedGameData = null;

let cachedPlayerData = {};

let unsubscribePlayerDocListener = null;

let unsubscribePlayersCollectionListener = null;

function listenForSyncGameUpdates() {
    // 1. เคลียร์ Listener เก่า
    if (unsubscribeLiveGameListener) unsubscribeLiveGameListener();
    if (unsubscribePlayerDocListener) unsubscribePlayerDocListener();
    if (unsubscribePlayersCollectionListener) unsubscribePlayersCollectionListener();

    // === [เพิ่มส่วนนี้] ล้างข้อมูลเก่าทิ้งก่อนเริ่มฟังห้องใหม่เสมอ ===
    cachedPlayerData = {}; 
    cachedGameData = null;
    // ======================================================

    const gameRef = doc(db, `artifacts/${appId}/public/data/syncGames`, currentLiveGameId);

    // 2. ฟังข้อมูลสถานะเกม (Main Doc)
    unsubscribeLiveGameListener = onSnapshot(gameRef, (docSnap) => {
        if (!docSnap.exists()) {
            sessionStorage.removeItem('activeGameSession');
            showMessage("กิจกรรมสิ้นสุดลงแล้ว");
            {
                showView('student');
            }
            return;
        }

        cachedGameData = docSnap.data();
        if (cachedGameData.shuffledQuiz) {
            currentQuizData = cachedGameData.shuffledQuiz;
        }
        syncDataAndRender();
    });

    // 3. ฟังข้อมูลผู้เล่น (Subcollection)
    const playersColRef = collection(db, `artifacts/${appId}/public/data/syncGames/${currentLiveGameId}/players`);

    {
        if (localTeamPlayers && localTeamPlayers.length > 0) {
            const q = query(playersColRef, where('name', 'in', localTeamPlayers));
            unsubscribePlayersCollectionListener = onSnapshot(q, (snapshot) => {
                snapshot.docChanges().forEach((change) => {
                    if (change.type === "added" || change.type === "modified") {
                        cachedPlayerData[change.doc.id] = change.doc.data();
                    }
                });
                syncDataAndRender();
            });
        }
    }
}

function syncDataAndRender() {
    if (!cachedGameData) return;
    const mkm27Start=window.MKMPerf?.start();
    window.MKMTheme?.applyLiveRoom(cachedGameData);

    // คำนวณสถานะ 'answered' อัตโนมัติ (เพื่อไม่ต้องเขียน Database บ่อยๆ)
    const playersDisplay = {};
    const currentIndex = cachedGameData.currentQuestionIndex;

    Object.keys(cachedPlayerData).forEach(pid => {
        const p = cachedPlayerData[pid];
        // ตรวจสอบว่าผู้เล่นตอบข้อปัจจุบันหรือยัง
        const hasAnsweredThisTurn = p.answers && p.answers.some(a => a.questionIndex === currentIndex);
        
        playersDisplay[pid] = {
            ...p,
            answered: hasAnsweredThisTurn // Override ค่านี้ให้ UI เดิมเอาไปใช้
        };
    });

    // รวมร่างข้อมูล
    const mergedGameData = {
        ...cachedGameData,
        players: playersDisplay
    };

    // ส่งให้ UI เดิมของคุณทำงานต่อ (ไม่ต้องแก้ UI)
    {
        updateStudentSyncView(mergedGameData);
    }
    try{mkm22AfterSync(mergedGameData);}catch(e){console.warn("Game visual effects",e);}
    mkm29Render(mergedGameData,false,currentMode,localTeamPlayers||[],currentLiveGameId);
    window.MKMPerf?.end('Sync',mkm27Start);
}

const mkm27ListCache=new WeakMap();

function mkm27PatchList(container,items){
 if(!container)return;
 let old=mkm27ListCache.get(container);
 if(!old){old=new Map();container.replaceChildren();}
 const next=new Map();let cursor=container.firstChild;
 for(const item of items){
   let key=String(item.key),suffix=0;while(next.has(key))key=String(item.key)+'#'+(++suffix);const previous=old.get(key);
   let node=previous?.node;
   if(!node||previous.html!==item.html||node.parentNode!==container){
     const template=document.createElement('template');template.innerHTML=item.html.trim();
     const fresh=template.content.firstElementChild;
     if(!fresh)continue;
     if(node?.parentNode===container){if(node===cursor)cursor=node.nextSibling;node.remove();}
     node=fresh;
   }
   if(node!==cursor)container.insertBefore(node,cursor);
   cursor=node.nextSibling;
   next.set(key,{node,html:item.html});
 }
 while(cursor){const following=cursor.nextSibling;cursor.remove();cursor=following;}
 for(const [key,record] of old)if(!next.has(key)&&record.node.parentNode===container)record.node.remove();
 mkm27ListCache.set(container,next);
}

function syncQuestionImageHTML(question, embeddedComplex = false) {
    if (!question) return '';
    const hasImage = value => typeof value === 'string' && value.trim() && value.trim().toLowerCase() !== 'null';
    if (embeddedComplex && hasImage(question.onetComplex?.imageCode)) return '';
    const code = [question.onetComplex?.imageCode, question.imageCode, question.onetGroup?.imageCode].find(hasImage);
    return code ? `<div class="sync-question-media">${code}</div>` : '';
}

function updateStudentSyncView(gameData) {
    const myName = localTeamPlayers[0];
    const myData = gameData.players[myName] || {}; 

    if (syncQuestionTimerInterval) clearInterval(syncQuestionTimerInterval);
    
    switch (gameData.status) {
        case 'lobby':
            showView('live-game');
            liveGameView.innerHTML = `<div class="sync19-game bg-indigo-700 text-white rounded-lg p-8 text-center flex flex-col items-center justify-center h-full"><h2>เข้าร่วมสำเร็จ!</h2>${syncAvatarLocalRoster(gameData)}<p>รอผู้ควบคุมเริ่มเกม...</p></div>`;
            break;
            
        case 'question':
            // ตรวจสอบว่ามีการเปลี่ยนข้อใหม่หรือไม่
            if (gameData.currentQuestionIndex !== lastSeenQuestionIndex) {
                console.log("New question detected. Cleaning up.");
                
                // --- [จุดที่แก้ไข: ย้ายการรีเซ็ตลำดับมาไว้ตรงนี้] ---
                // จะรีเซ็ตเป็นคนแรก เฉพาะเมื่อ "ขึ้นข้อใหม่" เท่านั้น
                localPlayerTurnIndex = 0; 
                // -------------------------------------------

                // 1. ล้าง SessionStorage
                sessionStorage.removeItem('powerupUsedThisTurn'); 
                sessionStorage.removeItem('onSecondChance');
                sessionStorage.removeItem('pollUsedThisTurn'); 
                
                const oldMarketFlagPrefix = 'freeMarketEntryUsed_q' + lastSeenQuestionIndex;
                const oldPowerupFlagPrefix = 'powerupUsed_q' + lastSeenQuestionIndex; 
                const oldHiddenOptionsPrefix = 'hiddenOptions_q' + lastSeenQuestionIndex;

                Object.keys(sessionStorage).forEach(key => {
                    if (key.startsWith(oldMarketFlagPrefix) || key.startsWith(oldPowerupFlagPrefix) || key.startsWith(oldHiddenOptionsPrefix)) {
                        sessionStorage.removeItem(key);
                    }
                });

                // 2. ล้างสถานะค้างใน Database
                if (myData.isJinxed || myData.isForcedConfident || (myData.timeBonusThisQuestion || 0) > 0) {
                    const playerRef = doc(db, `artifacts/${appId}/public/data/syncGames/${currentLiveGameId}/players`, myName);
                    updateDoc(playerRef, {
                        isJinxed: false,
                        isForcedConfident: false,
                        timeBonusThisQuestion: 0
                    }).catch(e => console.error("Auto-cleanup failed:", e));
                }

                lastSeenQuestionIndex = gameData.currentQuestionIndex;
            }

            // --- [จุดที่แก้ไข: ลบบรรทัดนี้ออก] ---
            // localPlayerTurnIndex = 0; <--- ลบออก เพราะมันทำให้เด้งกลับทุกครั้งที่ซื้อของ
            // -------------------------------

            const allLocalPlayersAnswered = localTeamPlayers.every(name => gameData.players[name]?.answered === true);
            
            if (allLocalPlayersAnswered) {
                liveGameView.innerHTML = `<div class="sync19-game bg-indigo-700 text-white rounded-lg p-8 text-center flex flex-col items-center justify-center h-full"><h2>ส่งคำตอบครบแล้ว!</h2><p>รอผู้เล่นคนอื่นสักครู่...</p></div>`;
            } else {
                renderStudentSyncQuestionView(gameData);
                
                // Logic Timer (เหมือนเดิม)
                if (gameData.timerMode === 'per_question') {
                    if (!gameData.questionDisplayedAt) return; 
                    
                    const startTime = gameData.questionDisplayedAt.toDate().getTime();
                    const duration = gameData.timerDuration * 1000;

                    const myBonuses = localTeamPlayers.map(name => gameData.players[name]?.timeBonusThisQuestion || 0);
                    const activeBonusMs = Math.max(...myBonuses, 0);
                    const endTime = startTime + duration + activeBonusMs; 

                    syncQuestionTimerInterval = setInterval(() => {
                        const remaining = endTime - Date.now();
                        const timerBar = document.getElementById('sync-timer-bar');
                        const countdown = document.getElementById('sync-timer-countdown');
                        if (remaining <= 0) {
                            clearInterval(syncQuestionTimerInterval);
                            if (timerBar) timerBar.style.width = '0%';
                            if (countdown) countdown.textContent = '0';
                            
                            // ตรวจสอบว่าใครที่ยังไม่ได้ตอบเมื่อเวลาหมด
                            const currentPlayer = localTeamPlayers[localPlayerTurnIndex];
                            if (gameData.players[currentPlayer]?.answered !== true) {
                                liveGameView.innerHTML = `
                                    <div class="sync19-game bg-indigo-700 text-white rounded-lg p-8 text-center flex flex-col items-center justify-center h-full">
                                        <i class="fas fa-clock fa-3x text-yellow-300 mb-4"></i>
                                        <h2 class="text-3xl font-bold">หมดเวลา!</h2>
                                        <p class="mt-4 text-xl text-indigo-200">รอผู้ควบคุม... (คำตอบของคุณไม่ถูกบันทึก)</p>
                                    </div>
                                `;
                            }
                        } else {
                            if (timerBar && countdown) {
                                const totalDurationWithBonus = duration + activeBonusMs;
                                const percentage = totalDurationWithBonus > 0 ? (remaining / totalDurationWithBonus) * 100 : 0;
                                timerBar.style.width = `${percentage}%`;
                                countdown.textContent = Math.ceil(remaining / 1000);
                            }
                        }
                    }, 500); 
                }
            }
            break;
        
        case 'summary':
            liveGameView.innerHTML = `
                <div class="sync19-game bg-indigo-700 text-white rounded-lg p-8 text-center flex flex-col items-center justify-center h-full">
                    <div class="loader"></div>
                    <h2 class="text-3xl font-bold mt-4">ทุกคนตอบครบแล้ว!</h2>
                    <p class="mt-4 text-xl text-indigo-200">รอผู้ควบคุมแสดงผลลัพธ์...</p>
                </div>
            `;
            break;
            
       case 'results':
            localPlayerTurnIndex = 0; // รีเซ็ตตอนหน้าสรุปผลได้ (เพื่อเตรียมพร้อมสำหรับรอบหน้า)
            const variant = gameData.gameVariant || 'classic';
            
            if (variant === 'anonymous' || variant === 'anonymous_reveal_end') {
                renderStudentAnonymousResultsView(gameData, gameData.currentQuestionIndex);
            } else if (variant === 'competition') {
                renderStudentCompetitionResultsView(gameData, gameData.currentQuestionIndex); 
            } else {
                renderStudentSyncResultsView(gameData);
            }
            break;
            
        case 'podium':
            releaseWakeLock();
            stopDimTimer();
            exitFullscreen();
            isQuizActive = false;
            document.removeEventListener('fullscreenchange', handleFullscreenChange);
            document.removeEventListener('visibilitychange', handleVisibilityChange);
            sessionStorage.removeItem('activeGameSession');
            
            const currentHTML = liveGameView.innerHTML;
            const isAlreadyShowingResults = currentHTML.includes('สรุปคะแนนของคุณ') || currentHTML.includes('สรุปอันดับ');

            if (!isAlreadyShowingResults) {
                const finalVariant = gameData.gameVariant || 'classic';
                const lastQIndex = gameData.shuffledQuiz.questions.length - 1; 

                if (finalVariant === 'anonymous' || finalVariant === 'anonymous_reveal_end') {
                    renderStudentAnonymousResultsView(gameData, lastQIndex);
                } else if (finalVariant === 'competition') {
                    renderStudentCompetitionResultsView(gameData, lastQIndex); 
                } else {
                    renderStudentSyncResultsView(gameData);
                }
            }

            const allParagraphs = liveGameView.querySelectorAll('p');
            allParagraphs.forEach(p => {
                if (p.textContent.includes('เตรียมพบกับผลสรุปสุดท้าย') || 
                    p.textContent.includes('รอผู้ควบคุม')) {
                    p.style.display = 'none';
                }
            });

            if (!document.getElementById('student-exit-game-btn')) {
                const exitButtonHTML = `
                    <div class="w-full flex justify-center mt-8 pb-8 fade-in">
                        <button id="student-exit-game-btn" onclick="window.location.reload()" class="bg-red-600 hover:bg-red-700 text-white font-bold py-3 px-8 rounded-full text-xl shadow-lg transition-transform transform hover:scale-105 flex items-center gap-2">
                            <i class="fas fa-sign-out-alt"></i> จบเกมและกลับหน้าหลัก
                        </button>
                    </div>
                `;
                if (liveGameView.firstElementChild) {
                    liveGameView.firstElementChild.insertAdjacentHTML('beforeend', exitButtonHTML);
                } else {
                    liveGameView.insertAdjacentHTML('beforeend', exitButtonHTML);
                }
            }
            break;
    }
}

function renderStudentSyncResultsView(gameData) {

if (gameData.gameVariant === 'exam_strict') {
        const container = document.getElementById('player-content') || document.getElementById('live-game-view');
        
        // 1. ดึงข้อมูลผู้เล่นทั้งหมดเพื่อคำนวณสถิติ
        let allPlayers = [];
        if (gameData.publicLeaderboard && gameData.publicLeaderboard.length > 0) {
            allPlayers = gameData.publicLeaderboard;
        } else {
            allPlayers = Object.values(gameData.players || {});
        }
        
        const totalPlayers = allPlayers.length;

        // 2. คำนวณสถิติ (คะแนนดิบ)
        const scores = allPlayers.map(p => p.score || 0); // ใช้คะแนนดิบ (score)
        const maxScore = scores.length > 0 ? Math.max(...scores) : 0;
        const minScore = scores.length > 0 ? Math.min(...scores) : 0;
        
        const maxCount = allPlayers.filter(p => (p.score || 0) === maxScore).length;
        const minCount = allPlayers.filter(p => (p.score || 0) === minScore).length;

        // 3. คำนวณคนได้เต็ม (Logic: ต้องตอบถูกทุกข้อจนถึงปัจจุบัน)
        const currentQIdx = (gameData.currentQuestionIndex !== undefined) ? gameData.currentQuestionIndex : -1;
        
        const perfectScorersCount = allPlayers.filter(p => {
            // ต้องมีประวัติการตอบ
            if (!p.answers || p.answers.length === 0) return false;
            
            // วนลูปเช็คย้อนหลังทุกข้อ (0 ถึง currentQIdx)
            for (let i = 0; i <= currentQIdx; i++) {
                const ans = p.answers.find(a => a.questionIndex === i);
                // ถ้าหาคำตอบไม่เจอ หรือ ตอบผิด = ไม่เต็ม
                if (!ans || !ans.isCorrect) return false; 
            }
            return true;
        }).length;

        // 4. สร้าง HTML (Design เดียวกับ Admin แต่ย่อส่วน)
        const dashboardHTML = `
            <div class="sync19-game flex flex-col items-center justify-center h-full w-full p-4 text-white animate-fade-in bg-gray-900 rounded-lg">
                
                <div class="text-center mb-6 mt-4">
                    <h2 class="text-2xl font-bold text-gray-200 mb-1">
                        <i class="fas fa-chart-pie mr-2 text-blue-400"></i> ภาพรวมการสอบ
                    </h2>
                    <p class="text-xs text-gray-400">ผู้เข้าสอบทั้งหมด: <span class="text-white font-bold">${totalPlayers}</span> คน</p>
                </div>

                <div class="grid grid-cols-1 gap-4 w-full max-w-sm">
                    <div class="bg-gray-800 p-5 rounded-xl border border-yellow-500/30 shadow-lg relative overflow-hidden flex justify-between items-center">
                        <div>
                            <h3 class="text-gray-400 text-[10px] uppercase tracking-wider mb-1">คะแนนสูงสุด</h3>
                            <div class="text-4xl font-black text-yellow-400 leading-none">${maxScore}</div>
                        </div>
                        <div class="text-right">
                            <span class="text-[10px] text-gray-500 block">จำนวน</span>
                            <span class="text-xl font-bold text-white">${maxCount}</span> <span class="text-xs">คน</span>
                        </div>
                        <i class="fas fa-trophy absolute -bottom-2 -left-2 text-6xl text-yellow-500/10 z-0"></i>
                    </div>
                    
                    <div class="bg-gray-800 p-5 rounded-xl border border-green-500/30 shadow-lg relative overflow-hidden flex justify-between items-center">
                        <div>
                            <h3 class="text-gray-400 text-[10px] uppercase tracking-wider mb-1">ทำได้เต็ม (ถึงข้อนี้)</h3>
                            <div class="text-4xl font-black text-green-400 leading-none">${perfectScorersCount}</div>
                        </div>
                        <div class="text-right">
                            <span class="text-[10px] text-gray-500 block">จากทั้งหมด</span>
                            <span class="text-xl font-bold text-white">${totalPlayers}</span> <span class="text-xs">คน</span>
                        </div>
                        <i class="fas fa-star absolute -bottom-2 -left-2 text-6xl text-green-500/10 z-0"></i>
                    </div>

                    <div class="bg-gray-800 p-5 rounded-xl border border-red-500/30 shadow-lg relative overflow-hidden flex justify-between items-center">
                        <div>
                            <h3 class="text-gray-400 text-[10px] uppercase tracking-wider mb-1">คะแนนต่ำสุด</h3>
                            <div class="text-4xl font-black text-red-400 leading-none">${minScore}</div>
                        </div>
                        <div class="text-right">
                            <span class="text-[10px] text-gray-500 block">จำนวน</span>
                            <span class="text-xl font-bold text-white">${minCount}</span> <span class="text-xs">คน</span>
                        </div>
                        <i class="fas fa-arrow-down absolute -bottom-2 -left-2 text-6xl text-red-500/10 z-0"></i>
                    </div>
                </div>

                <div class="mt-8 text-center animate-pulse pb-8">
                    <p class="text-lg text-blue-300 font-bold">รอผู้ควบคุมไปข้อต่อไป...</p>
                    <p class="text-xs text-gray-500 mt-2">*ระบบซ่อนคะแนนส่วนตัวเพื่อลดความกดดัน</p>
                </div>
            </div>
        `;

        if(container) container.innerHTML = dashboardHTML;
        return;
    }

    // 1. ดึงผู้เล่น "ทุกคน" ในห้อง
    let allPlayersSource = [];
    if (gameData.publicLeaderboard && Array.isArray(gameData.publicLeaderboard) && gameData.publicLeaderboard.length > 0) {
        allPlayersSource = gameData.publicLeaderboard;
    } else {
        allPlayersSource = Object.values(gameData.players || {});
    }

    const variant = gameData.gameVariant || 'classic';
    const isRevealAtEndMode = (variant === 'reveal_at_end' || variant === 'anonymous_reveal_end');
    const questions = gameData.shuffledQuiz.questions;
    
    const limitIndex = (isRevealAtEndMode && gameData.reviewQuestionIndex !== undefined) 
                       ? gameData.reviewQuestionIndex 
                       : gameData.currentQuestionIndex;
    
    const questionIndexToCheck = (isRevealAtEndMode) ? gameData.reviewQuestionIndex : gameData.currentQuestionIndex;

    // 2. คำนวณคะแนน
    const allPlayersCalculated = allPlayersSource.map(p => {
        const answersToConsider = (p.answers || []).filter(ans => ans.questionIndex <= limitIndex);
        let realScore = 0;
        let points = 0; 
        if (isRevealAtEndMode) {
            realScore = (gameData.cardMode || gameData.shuffledQuiz.onetImportVersion===2) ? onetWeightedAnswers(gameData.shuffledQuiz,answersToConsider) : answersToConsider.filter(a => a.isCorrect).length;
            points = answersToConsider.reduce((sum, a) => sum + (a.pointsAwarded || 0), 0);
        } else {
            realScore = p.score || 0;
            points = p.totalPoints || 0;
        }
        
        // --- [FIX LOGIC START] คำนวณ Streak แบบเข้มงวด (เหมือน Admin) ---
        let dynamicStreak = 0;
        
        for (let i = 0; i <= limitIndex; i++) {
             const ans = answersToConsider.find(a => a.questionIndex === i);
             if (ans) {
                const isComboBreaker = (ans.powerupUsed && ans.powerupUsed !== 'wagerMultiplier') || ans.usedBuyTime;
                if (ans.isCorrect) {
                     dynamicStreak = isComboBreaker ? 0 : dynamicStreak + 1;
                } else {
                    dynamicStreak = 0;
                }
             } else {
                 // ถ้าไม่มีคำตอบในรอบนี้ = ผิด = รีเซ็ต
                 dynamicStreak = 0;
             }
        }
        // --- [FIX LOGIC END] ---

        return { ...p, realScore, totalPoints: points, answers: p.answers, correctStreak: dynamicStreak };
    });

    const maxPoints = Math.max(...allPlayersCalculated.map(p => p.totalPoints), -Infinity);
    const maxRawScore = Math.max(...allPlayersCalculated.map(p => p.realScore), -Infinity);
    const isMarketMode = gameData.isBlackMarketEnabled === true || mkm293WagerAllowed(gameData);

    // จัดเรียงและคำนวณอันดับ
    const sortedAllPlayers = [...allPlayersCalculated].sort((a, b) => {
        if (isMarketMode) {
            const pointsDiff = b.totalPoints - a.totalPoints;
            if (pointsDiff !== 0) return pointsDiff;
            const scoreDiff = b.realScore - a.realScore;
            if (scoreDiff !== 0) return scoreDiff;
            return (a.name || '').localeCompare(b.name || '', 'th');
        } else {
            const pointsDiff = b.totalPoints - a.totalPoints;
            if (pointsDiff !== 0) return pointsDiff;
            const scoreDiff = b.realScore - a.realScore;
            if (scoreDiff !== 0) return scoreDiff;
            return (a.name || '').localeCompare(b.name || '', 'th');
        }
    });

    let currentRank = 1;
    for (let i = 0; i < sortedAllPlayers.length; i++) {
        if (i > 0) {
            const prev = sortedAllPlayers[i - 1];
            const curr = sortedAllPlayers[i];
            let isTied = false;
            if (isMarketMode) {
                 isTied = (curr.totalPoints === prev.totalPoints) && (curr.realScore === prev.realScore);
            } else {
                 isTied = (curr.totalPoints === prev.totalPoints) && (curr.realScore === prev.realScore);
            }

            if (!isTied) {
                currentRank = i + 1;
            }
        }
        sortedAllPlayers[i].displayRank = currentRank;
    }

    // กรองเฉพาะผู้เล่นในเครื่องนี้
    let myPlayersToRender = sortedAllPlayers.filter(p => localTeamPlayers.includes(p.name));
    myPlayersToRender.sort((a, b) => (b.totalPoints || 0) - (a.totalPoints || 0));

    let footerMessageHTML = '';
    const isLastQuestion = (isRevealAtEndMode) ? (limitIndex >= questions.length - 1) : (gameData.currentQuestionIndex >= questions.length - 1);
    
    if (gameData.status === 'podium') {
        footerMessageHTML = ''; 
    } else if (isLastQuestion) {
        footerMessageHTML = `<p class="mt-8 text-xl font-bold text-yellow-300 animate-pulse">เตรียมพบกับผลสรุปสุดท้าย!</p>`;
    } else {
        footerMessageHTML = `<p class="mt-8 text-lg text-indigo-200">รอผู้ควบคุมไปข้อต่อไป...</p>`;
    }

    const potHTML = getCentralPotHTML(gameData);

    const resultsHTML = `
        <div class="sync19-game bg-indigo-700 text-white rounded-lg p-6 flex flex-col h-full items-center justify-center">
            
            <div class="mb-4 scale-110">${potHTML}</div>

            <h2 class="text-3xl font-bold mb-6 text-center">สรุปคะแนนของคุณ</h2>
            <div class="w-full max-w-lg space-y-3">
                ${myPlayersToRender.map((player, index) => {
                    let bgClass = 'bg-white text-gray-800';
                    const currentAnswer = (player.answers || []).find(a => a.questionIndex === questionIndexToCheck);

                    let potBonusHTML = '';
                    if (currentAnswer && currentAnswer.potBonus > 0) {
                        potBonusHTML = `<span class="text-xs bg-yellow-100 text-yellow-800 px-2 py-0.5 rounded-full font-bold ml-1 shadow-sm border border-yellow-300" title="ส่วนแบ่งจากคนตอบผิด">+${currentAnswer.potBonus} Pot</span>`;
                    }

                    let turnStatusIconsHTML = '';
                    if (currentAnswer) {
                        if (currentAnswer.wasForced) turnStatusIconsHTML += '<span title="โดนบังคับ">👻</span>';
                        if (currentAnswer.wasJinxed) turnStatusIconsHTML += '<span title="โดนคำสาป">😈</span>';
                        if (currentAnswer.usedBuyTime) turnStatusIconsHTML += '<span title="ใช้เวลา">⏳</span>';
                        const item = currentAnswer.powerupUsed;
                        if (item) {
                             const icons = { 'poll': '📊', 'cutOne': '✂️', 'insurance': '🛡️', 'fiftyFifty': '🌗', 'wagerMultiplier': '💰', 'secondChance': '🔁', 'revealOptions': '👁️' };
                             if (icons[item]) turnStatusIconsHTML += `<span title="ใช้ ${item}">${icons[item]}</span>`;
                        }
                    }

                    if (currentAnswer) {
                        const isCorrect = currentAnswer.isCorrect;
                        const isConfident = (currentAnswer.wasConfident === true || currentAnswer.wasConfident === 'confident');
                        const powerupUsed = currentAnswer.powerupUsed;
                        if (powerupUsed === 'wagerMultiplier') {
                            bgClass = isCorrect ? 'bg-yellow-300 text-yellow-900 font-bold' : 'bg-red-700 text-white font-bold';
                        } else if (isConfident) {
                            bgClass = isCorrect ? 'bg-[#4ADE80] text-green-900 font-bold' : 'bg-[#EF4444] text-white font-bold';
                        } else if (isCorrect) {
                            bgClass = 'bg-[#DCFCE7] text-green-900';
                        } else {
                            bgClass = 'bg-red-100 text-red-900';
                        }
                    } else {
                        // [เพิ่ม] ถ้าไม่ได้ตอบ (หมดเวลา) ให้พื้นหลังเป็นสีแดง (ผิด)
                        bgClass = 'bg-red-100 text-red-900';
                    }
                    
                    let punishmentHTML = '';
                    if (currentAnswer && currentAnswer.powerupUsed === 'wagerMultiplier' && !currentAnswer.isCorrect) {
                        punishmentHTML = `
                            <div class="mt-2 p-2 bg-red-600 text-white rounded-lg text-center animate-bounce">
                                <i class="fas fa-hand-holding-usd fa-2x mb-1"></i>
                                <p class="text-sm font-bold">เดิมพันผิด!</p>
                                <p class="text-lg font-extrabold text-yellow-300">💸 เงินถูกยึดเข้ากองกลาง!</p>
                            </div>
                        `;
                    }

                    const pointsDisplay = player.totalPoints >= 0 
                        ? `(+${player.totalPoints.toLocaleString()})` 
                        : `(${player.totalPoints.toLocaleString()})`;

                    let statusIconHTML = '';
                    const totalAnswersSoFar = player.answers.length;
                    const totalQuestionsAsked = limitIndex + 1;

                    if (totalAnswersSoFar > 0) {
                        if (isMarketMode) {
                            if (player.totalPoints === maxPoints && maxPoints > 0) statusIconHTML += '<span class="text-yellow-500 ml-1 text-2xl drop-shadow-md" title="เจ้าพ่อตลาดมืด">👑</span>';
                            if (player.realScore === maxRawScore && maxRawScore > 0) statusIconHTML += '<span class="text-blue-500 ml-1 text-2xl drop-shadow-md" title="เทพวิชาการ">🎓</span>';
                        } else {
                            if (player.realScore === (gameData.shuffledQuiz.onetImportVersion===2 ? onetMaxThrough(gameData.shuffledQuiz,totalQuestionsAsked-1) : totalQuestionsAsked)) statusIconHTML += '<span class="text-yellow-400 ml-1 text-xl drop-shadow-md">⭐</span>';
                        }
                        
                        const hasGoodIcon = statusIconHTML.includes('👑') || statusIconHTML.includes('🎓') || statusIconHTML.includes('⭐');
                        if (!hasGoodIcon && player.totalPoints < 0) statusIconHTML += '<span class="text-red-500 ml-1 text-xl">⚠️</span>';
                    }
                    
                    let fireIconHTML = '';
                    const turnUsedBuyTime = currentAnswer && currentAnswer.usedBuyTime;
                    const turnUsedItem = currentAnswer && currentAnswer.powerupUsed && currentAnswer.powerupUsed !== 'wagerMultiplier';

                    if (!turnUsedBuyTime && !turnUsedItem) {
                        // --- [ใช้ค่าที่คำนวณใหม่] ---
                        const pStreak = player.correctStreak || 0;
                        if (pStreak >= 3) {
                            fireIconHTML = `<span class="ml-2 text-orange-500 animate-pulse font-bold">🔥 x${pStreak}</span>`;
                        }
                    }

                    return `
                    <div class="mkm221-student-row ${bgClass} p-3 rounded-lg flex flex-col gap-2 border-2 border-black/10 shadow-sm transition-all" ${mkm22RankAttrs(player,player.name,player.displayRank,limitIndex,gameData)}>
                        <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                            
                            <div class="flex items-center gap-3 w-full sm:w-auto">
                                <div class="flex-shrink-0 w-8 h-8 flex items-center justify-center rounded-full bg-black/10 font-bold text-lg">
                                    ${player.displayRank}
                                </div>
                                <div class="mkm221-identity">
                                    ${syncAvatarHTML(gameData,player.name,player,"small",localTeamPlayers.includes(player.name))}<span class="sync20-score-name font-bold text-lg leading-tight">
                                        ${mkmNameHTML(player.name)}
                                    </span>
                                    ${statusIconHTML||fireIconHTML?`<span class="sync20-badges">${statusIconHTML}${fireIconHTML}</span>`:''}
                                    ${turnStatusIconsHTML?`<span class="sync20-subline mkm221-badges">${turnStatusIconsHTML}</span>`:''}
                                </div>
                            </div>

                            <div class="flex items-center justify-between sm:justify-end w-full sm:w-auto pl-11 sm:pl-0">
                                <span class="text-sm opacity-70 sm:hidden">คะแนนรวม:</span>
                                <div class="text-right whitespace-nowrap">
                                    <span class="font-bold text-xl">${player.realScore}</span>
                                    <span class="text-sm opacity-80 ml-1 font-medium">${pointsDisplay}</span>
                                    ${potBonusHTML}
                                </div>
                            </div>

                        </div>
                        ${punishmentHTML}
                    </div>
                `}).join('')}
            </div>
            ${footerMessageHTML} 
        </div>
    `;
    liveGameView.innerHTML = resultsHTML;
}

function renderStudentAnonymousResultsView(gameData, questionIndexToShow) {
    let players = [];
    if (gameData.publicLeaderboard) {
        players = gameData.publicLeaderboard;
    } else {
        players = Object.values(gameData.players || {});
    }

    const variant = gameData.gameVariant || 'classic';
    const isRevealAtEndMode = (variant === 'reveal_at_end' || variant === 'anonymous_reveal_end');
    const isRevealed = (gameData.isAnonymousRevealed === true);
    const questions = gameData.shuffledQuiz.questions;
    const limitIndex = (isRevealAtEndMode && gameData.reviewQuestionIndex !== undefined) ? gameData.reviewQuestionIndex : questionIndexToShow;

    const playersWithScores = players.map(p => {
        const answersToConsider = (p.answers || []).filter(ans => ans.questionIndex <= limitIndex);
        let realScore = 0, points = 0;
        if (isRevealAtEndMode) {
            realScore = (gameData.cardMode || gameData.shuffledQuiz.onetImportVersion===2) ? onetWeightedAnswers(gameData.shuffledQuiz,answersToConsider) : answersToConsider.filter(a => a.isCorrect).length;
            points = answersToConsider.reduce((sum, a) => sum + (a.pointsAwarded || 0), 0);
        } else {
            realScore = p.score || 0;
            points = p.totalPoints || 0;
        }
        
        // --- [FIX LOGIC START] คำนวณ Streak แบบเข้มงวดสำหรับโหมด Anonymous ---
        let dynamicStreak = 0;
        
        // วนลูปตั้งแต่ข้อแรกจนถึงข้อปัจจุบัน เพื่อหาจุดที่ "ไม่ได้ตอบ"
        for (let i = 0; i <= limitIndex; i++) {
             const ans = answersToConsider.find(a => a.questionIndex === i);
             
             if (ans) {
                // มีคำตอบ: เช็คว่าถูกไหม และใช้ไอเทมตัดคอมโบหรือไม่
                const isComboBreaker = (ans.powerupUsed && ans.powerupUsed !== 'wagerMultiplier') || ans.usedBuyTime;
                if (ans.isCorrect) {
                     dynamicStreak = isComboBreaker ? 0 : dynamicStreak + 1;
                } else {
                    dynamicStreak = 0; // ตอบผิด = รีเซ็ต
                }
             } else {
                 // ไม่มีคำตอบในข้อนี้ (หมดเวลา) = รีเซ็ตทันที
                 dynamicStreak = 0;
             }
        }
        // --- [FIX LOGIC END] ---

        return { ...p, realScore, totalPoints: points, answers: answersToConsider, correctStreak: dynamicStreak };
    });

    const maxPoints = Math.max(...playersWithScores.map(p => p.totalPoints), -Infinity);
    const maxRawScore = Math.max(...playersWithScores.map(p => p.realScore), -Infinity);
    const isMarketMode = gameData.isBlackMarketEnabled === true || mkm293WagerAllowed(gameData);

    const sortedPlayers = [...playersWithScores].sort((a, b) => {
        if (isMarketMode) {
            if (b.totalPoints !== a.totalPoints) return b.totalPoints - a.totalPoints;
            if (b.realScore !== a.realScore) return b.realScore - a.realScore;
        } else {
            if (b.totalPoints !== a.totalPoints) return b.totalPoints - a.totalPoints;
            if (b.realScore !== a.realScore) return b.realScore - a.realScore;
        }
        return (a.name || '').localeCompare(b.name || '', 'th');
    });

    // คำนวณอันดับ
    let currentRank = 1;
    for (let i = 0; i < sortedPlayers.length; i++) {
        if (i > 0) {
            const prev = sortedPlayers[i - 1];
            const curr = sortedPlayers[i];
            let isTied = (curr.totalPoints === prev.totalPoints) && (curr.realScore === prev.realScore);
            if (!isTied) {
                currentRank = i + 1;
            }
        }
        sortedPlayers[i].displayRank = currentRank;
    }

    let viewerPlayer = null;
    const localPlayerData = playersWithScores.filter(p => localTeamPlayers.includes(p.name));
    viewerPlayer = localPlayerData.length > 0 ? localPlayerData.sort((a, b) => b.totalPoints - a.totalPoints)[0] : null;
    
    if (!viewerPlayer) { 
        liveGameView.innerHTML = `<div class="sync19-game bg-indigo-700 text-white rounded-lg p-8 text-center flex flex-col items-center justify-center h-full"><h2>กำลังรอข้อมูลผู้เล่น...</h2></div>`;
        return;
    }
    const viewerPrimaryScore = isMarketMode ? viewerPlayer.totalPoints : viewerPlayer.totalPoints;
    const totalQuestionsAskedSoFar = limitIndex + 1;
    
    const scoresHtml = sortedPlayers.map((p, index) => {
        const realScoreSoFar = p.realScore;
        const pointsValue = p.totalPoints;
        
        const currentTurnAnswer = (p.answers || []).find(ans => ans.questionIndex === limitIndex); 

        let potBonusHTML = '';
        if (currentTurnAnswer && currentTurnAnswer.potBonus > 0) {
            potBonusHTML = `<span class="text-xs bg-yellow-100 text-yellow-800 px-2 py-0.5 rounded-full font-bold ml-1 shadow-sm border border-yellow-300" title="ส่วนแบ่งจากคนตอบผิด">+${currentTurnAnswer.potBonus} Pot</span>`;
        }

        let turnStatusIconsHTML = '';
        if (currentTurnAnswer) {
            if (currentTurnAnswer.wasForced) turnStatusIconsHTML += '<span title="โดนบังคับ">👻</span>';
            if (currentTurnAnswer.wasJinxed) turnStatusIconsHTML += '<span title="โดนคำสาป">😈</span>';
            if (currentTurnAnswer.usedBuyTime) turnStatusIconsHTML += '<span title="ใช้เวลา">⏳</span>';
            const powerupUsed = currentTurnAnswer.powerupUsed;
            if (powerupUsed) {
                const icons = { 'poll': '📊', 'cutOne': '✂️', 'insurance': '🛡️', 'fiftyFifty': '🌗', 'wagerMultiplier': '💰', 'secondChance': '🔁', 'buyTime': '⏳', 'revealOptions': '👁️' };
                if (icons[powerupUsed]) turnStatusIconsHTML += `<span title="ใช้ ${powerupUsed}">${icons[powerupUsed]}</span>`;
            }
        }
        
        let statusIconHTML = ''; 
        if (totalQuestionsAskedSoFar > 0) {
            if (isMarketMode) {
                if (pointsValue === maxPoints && maxPoints > 0) statusIconHTML += '<span class="text-yellow-300 ml-1 text-2xl drop-shadow-md" title="เจ้าพ่อตลาดมืด">👑</span>';
                if (realScoreSoFar === maxRawScore && maxRawScore > 0) statusIconHTML += '<span class="text-blue-300 ml-1 text-2xl drop-shadow-md" title="เทพวิชาการ">🎓</span>';
            } else {
                const isPerfectRealScore = (p.realScore === (gameData.shuffledQuiz.onetImportVersion===2 ? onetMaxThrough(gameData.shuffledQuiz,totalQuestionsAskedSoFar-1) : totalQuestionsAskedSoFar) && totalQuestionsAskedSoFar > 0);
                if (isPerfectRealScore) statusIconHTML = '<span class="text-yellow-300 ml-1">⭐</span>';
            }
            if (statusIconHTML === '' && pointsValue < 0) statusIconHTML = '<span class="text-red-400 ml-1">⚠️</span>';
        }
        
        let fireIconHTML = '';
        const turnUsedBuyTime = currentTurnAnswer && currentTurnAnswer.usedBuyTime;
        const turnUsedItem = currentTurnAnswer && currentTurnAnswer.powerupUsed && currentTurnAnswer.powerupUsed !== 'wagerMultiplier';

        // ใช้ correctStreak ที่คำนวณใหม่แล้ว
        if (!turnUsedBuyTime && !turnUsedItem) {
            const pStreak = p.correctStreak || 0;
            if (pStreak >= 3) {
                fireIconHTML = `<span class="ml-1 text-orange-500 animate-pulse font-bold text-sm">🔥 x${pStreak}</span>`;
            }
        }

        let highlightClass = 'bg-black/20'; 
        let isWagerWin = false;
        if (currentTurnAnswer) { 
            const isCorrect = currentTurnAnswer.isCorrect;
            const isConfident = (currentTurnAnswer.wasConfident === true || currentTurnAnswer.wasConfident === 'confident');
            const powerupUsed = currentTurnAnswer.powerupUsed; 
            if (powerupUsed === 'wagerMultiplier') {
                if (isCorrect) { highlightClass = 'bg-yellow-300 text-yellow-900 font-bold'; isWagerWin = true; } 
                else { highlightClass = 'bg-red-700 text-white font-bold'; }
            } else if (isConfident) {
                highlightClass = isCorrect ? 'bg-[#4ADE80] text-green-900 font-bold' : 'bg-[#EF4444] text-white font-bold';
            } else if (isCorrect) {
                highlightClass = 'bg-[#DCFCE7] text-green-900';
            }
        }
        
        let displayName = '';
        const realName = p.name;
        const nickname = gameData.playerNicknames?.[p.name] || '???';
        const isSelf = localTeamPlayers.includes(realName); 
        const nicknameColorClass = isWagerWin ? 'text-yellow-800' : 'text-gray-300';
        
        const targetPrimaryScore = isMarketMode ? p.totalPoints : p.totalPoints;
        const canSeeRealName = isRevealed || isSelf || (viewerPrimaryScore > targetPrimaryScore);

        if (canSeeRealName) {
             displayName = `
                <div class="flex flex-col">
                    <span class="font-bold">${mkmNameHTML(realName)}</span>
                    <span class="text-sm ${nicknameColorClass}">(${srE(nickname)})</span>
                </div>`;
        } else { 
             displayName = `<span class="font-bold">${srE(nickname)}</span>`;
        }
        
        if (isSelf) {
            displayName = `<div class="flex items-center gap-2"><div>${displayName}</div><span class="text-xs bg-white/20 px-2 py-0.5 rounded-full whitespace-nowrap">คุณ</span></div>`;
        }
        
        const allIcons = `${statusIconHTML||fireIconHTML?`<span class="sync20-badges">${statusIconHTML}${fireIconHTML}</span>`:''}${turnStatusIconsHTML?`<span class="sync20-subline mkm221-badges">${turnStatusIconsHTML}</span>`:''}`;
        const pointsDisplay = pointsValue >= 0 ? `(+${(pointsValue).toLocaleString()})` : `(${(pointsValue).toLocaleString()})`;

        return `
            <div class="mkm221-student-row flex justify-between items-start p-3 rounded-lg transition-all duration-300 ${highlightClass} gap-2" ${mkm22RankAttrs(p,p.name,p.displayRank,limitIndex,gameData)}>
                 <div class="flex flex-col sm:flex-row sm:items-center w-full gap-2">
                    
                    <div class="flex items-start sm:items-center gap-3 flex-grow min-w-0">
                         <div class="flex-shrink-0 w-8 h-8 flex items-center justify-center rounded-full bg-black/10 font-bold text-lg mt-1 sm:mt-0">
                            ${p.displayRank}
                        </div>
                        <div class="mkm221-identity">
                            ${syncAvatarHTML(gameData,p.name,p,"small",isSelf,"dashboard")} ${displayName}
                            ${allIcons}
                        </div>
                    </div>

                    <div class="flex items-center justify-between sm:justify-end w-full sm:w-auto pl-11 sm:pl-0 mt-1 sm:mt-0">
                         <span class="text-sm opacity-70 sm:hidden">คะแนนรวม:</span>
                         <div class="text-right whitespace-nowrap">
                            <span class="font-bold text-xl">${realScoreSoFar}</span>
                            <span class="text-sm opacity-80 ml-1 font-medium">${pointsDisplay}</span>
                            ${potBonusHTML} </div>
                    </div>

                 </div>
            </div>`;
    }).join('');

    let footerMessageHTML = '';
    const isLastQuestion = (isRevealAtEndMode) ? (limitIndex >= questions.length - 1) : (gameData.currentQuestionIndex >= questions.length - 1);
    
    if (gameData.status === 'podium') {
        footerMessageHTML = ''; 
    } else if (isLastQuestion) {
        footerMessageHTML = `<p class="mt-8 text-xl font-bold text-yellow-300 animate-pulse">เตรียมพบกับผลสรุปสุดท้าย!</p>`;
    } else {
        footerMessageHTML = `<p class="mt-8 text-lg text-indigo-200">รอผู้ควบคุมไปข้อต่อไป...</p>`;
    }

    const potHTML = getCentralPotHTML(gameData);

    const dashboardHtml = `
        <div class="sync19-game bg-indigo-700 text-white rounded-lg p-6 flex flex-col h-full items-center justify-center">
            
            <div class="mb-4 scale-110">${potHTML}</div>

            <h2 class="text-3xl font-bold mb-6 text-center">สรุปอันดับ (รายบุคคล)</h2>
            <div class="w-full max-w-lg space-y-2">${scoresHtml}</div>
            ${footerMessageHTML}
        </div>
    `;
    liveGameView.innerHTML = dashboardHtml;
}

function renderStudentCompetitionResultsView(gameData, questionIndexToShow) {
    const players = Object.values(gameData.players || {});
    const currentQuestionIndex = questionIndexToShow; 
    const variant = gameData.gameVariant || 'classic';
    const questions = gameData.shuffledQuiz.questions;

    const playersWithScores = players.map(p => {
        const realScore = p.score || 0; 
        const points = p.totalPoints || 0; 
        const answersToConsider = (p.answers || []).filter(ans => (variant === 'reveal_at_end') ? ans.questionIndex <= currentQuestionIndex : true);
        return { ...p, realScore: realScore, totalPoints: points, answers: answersToConsider };
    });

    const isMarketMode = gameData.isBlackMarketEnabled === true || mkm293WagerAllowed(gameData);

    const sortedPlayers = [...playersWithScores].sort((a, b) => {
        if (isMarketMode) {
            const scoreDiff = b.realScore - a.realScore;
            if (scoreDiff !== 0) return scoreDiff;
            const pointsDiff = b.totalPoints - a.totalPoints;
            if (pointsDiff !== 0) return pointsDiff;
            return (a.name || '').localeCompare(b.name || '', 'th');
        } else {
            const pointsDiff = b.totalPoints - a.totalPoints;
            if (pointsDiff !== 0) return pointsDiff;
            const scoreDiff = b.realScore - a.realScore;
            if (scoreDiff !== 0) return scoreDiff;
            return (a.name || '').localeCompare(b.name || '', 'th');
        }
    });

    // ▼▼▼ [START] คำนวณอันดับแบบ 1, 1, 3 ▼▼▼
    let currentRank = 1;
    for (let i = 0; i < sortedPlayers.length; i++) {
        if (i > 0) {
            const prev = sortedPlayers[i - 1];
            const curr = sortedPlayers[i];
            // ใช้ตรรกะเดียวกับตอน Sort
            let isTied = false;
            if (isMarketMode) {
                isTied = (curr.realScore === prev.realScore) && (curr.totalPoints === prev.totalPoints);
            } else {
                isTied = (curr.totalPoints === prev.totalPoints) && (curr.realScore === prev.realScore);
            }

            if (!isTied) {
                currentRank = i + 1;
            }
        }
        sortedPlayers[i].displayRank = currentRank;
    }
    // ▲▲▲ [END] คำนวณอันดับเสร็จสิ้น ▲▲▲
    
    // สร้าง HTML
    const scoresHtml = sortedPlayers.map((p, index) => {
        const perfectScoreSymbol = ''; 
        let highlightClass = 'bg-black/20'; 
        const realName = p.name;
        const divStyle = "line-height: 1.3; min-width: 0;"; 
        const spanStyle = "word-break: break-all;"; 
        const displayName = `<div style="${divStyle}" title="${mkmNameHTML(realName)}"><span style="${spanStyle}">${mkmNameHTML(realName)}</span>${perfectScoreSymbol}</div>`;
        const scoreHTML = ''; 

        // ▼▼▼ [แก้ไข HTML] ใช้ displayRank แทน index+1 ▼▼▼
        return `
            <div class="flex justify-between items-start p-3 rounded-lg transition-all duration-300 ${highlightClass} gap-2" ${mkm22RankAttrs(p,p.name,p.displayRank,questionIndexToShow,gameData)}>
                <span class="font-semibold text-left" style="flex-shrink: 0; min-width: 2.5rem;">${p.displayRank}.</span>
                <div class="flex-grow">${syncAvatarHTML(gameData,p.name,p)} ${displayName}</div>
                ${scoreHTML}
            </div>`;
        // ▲▲▲ [สิ้นสุดส่วนที่แก้ไข] ▲▲▲
    }).join('');

    let footerMessageHTML = '';
    const isLastQuestion = (variant === 'reveal_at_end') ? (gameData.reviewQuestionIndex >= questions.length - 1) : (gameData.currentQuestionIndex >= questions.length - 1);
    if (isLastQuestion) {
        footerMessageHTML = `<p class="mt-8 text-xl font-bold text-yellow-300 animate-pulse">เตรียมพบกับผลสรุปสุดท้าย!</p>`;
    } else {
        footerMessageHTML = `<p class="mt-8 text-lg text-indigo-200">รอผู้ควบคุมไปข้อต่อไป...</p>`;
    }

    const dashboardHtml = `
        <div class="sync19-game bg-indigo-700 text-white rounded-lg p-6 flex flex-col h-full items-center justify-center">
            <h2 class="text-3xl font-bold mb-6">สรุปอันดับ (รายบุคคล)</h2>
            
            <div class="w-full max-w-lg space-y-2">
                ${scoresHtml}
            </div>

            ${footerMessageHTML}
        </div>
    `;
    liveGameView.innerHTML = dashboardHtml;
}

function renderStudentSyncQuestionView(gameData) {

const isExamMode = (gameData.gameVariant === 'exam_strict');

    // 1. หาผู้เล่นปัจจุบันในเครื่องนี้
    while(localPlayerTurnIndex < localTeamPlayers.length && gameData.players[localTeamPlayers[localPlayerTurnIndex]]?.answered === true) {
        localPlayerTurnIndex++;
    }
    
    if (localPlayerTurnIndex >= localTeamPlayers.length) {
        localPlayerTurnIndex = localTeamPlayers.findIndex(name => gameData.players[name]?.answered !== true);
    }

    const currentPlayerOnDevice = localTeamPlayers[localPlayerTurnIndex];
    if (!currentPlayerOnDevice) return; 

    const playerData = gameData.players[currentPlayerOnDevice];
    const qIndex = gameData.currentQuestionIndex;
    const totalQuestions = gameData.shuffledQuiz.questions.length;
    const q = gameData.shuffledQuiz.questions[qIndex];
    const questionType = q.questionType || gameData.shuffledQuiz.quizType;
    
    let optionsHTML = '';
    let hasSubmitButton = false;

    // 2. ตรวจสอบสถานะไอเทมและ Flag
    const powerupFlagName = `powerupUsed_q${qIndex}_p${currentPlayerOnDevice}`;
    const activePowerup = sessionStorage.getItem(powerupFlagName);
    const isRevealed = (activePowerup === 'revealOptions'); 

    const hiddenFlagName = `hiddenOptions_q${qIndex}_p${currentPlayerOnDevice}`;
    const hiddenIndices = (JSON.parse(sessionStorage.getItem(hiddenFlagName) || '[]')).map(String);

    // --- [ส่วนการแสดงผลตัวเลือก] ---
    if(q.onetComplex){hasSubmitButton=true;optionsHTML=onetComplexHTML(q,gameData.shuffledQuiz,'synccx')+`<button id="sync-submit-btn" class="col-span-full bg-green-500 text-white p-4 rounded-lg font-bold">ส่งคำตอบทั้งข้อ</button>`;}
    else if ((questionType === 'short_answer'  || questionType === 'fill_in_no_choices') && isRevealed && q.options && q.options.length > 0) {
        optionsHTML = q.options.map((opt, i) => {
            if (hiddenIndices.includes(String(i))) return '';
            return `<button data-value="${opt}" data-index="${i}" class="live-answer-btn p-4 rounded-lg text-xl text-center bg-white text-gray-800 hover:bg-indigo-100 border-2 border-purple-300 shadow-md transform transition-transform hover:scale-105">${fqFractionDisplay(q,opt)}</button>`;
        }).join('');
    } 
    else if (questionType === 'short_answer' || questionType === 'fill_in_no_choices') {
        hasSubmitButton = true;
        const isNumericAnswer = q.idealAnswer && /^-?[\d.,]+$/.test(String(q.idealAnswer).trim());
        let inputFieldHTML = isNumericAnswer 
            ? `<input type="text" id="sync-short-answer-input" inputmode="decimal" class="w-full max-w-lg p-4 border-2 border-gray-300 rounded-lg text-gray-800 text-3xl text-center font-bold focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 outline-none" placeholder="0" autocomplete="off">`
            : `<textarea id="sync-short-answer-input" class="w-full max-w-lg p-3 border rounded-lg text-gray-800 text-lg" rows="3" placeholder="พิมพ์คำตอบของคุณ..."></textarea>`;

        optionsHTML = `<div class="w-full md:col-span-2 flex flex-col items-center gap-4">${mkmMathField(inputFieldHTML)}<button id="sync-submit-btn" class="bg-green-500 hover:bg-green-600 text-white font-bold py-3 px-8 rounded-lg text-xl"><i class="fas fa-paper-plane mr-2"></i>ส่งคำตอบ</button></div>`;
    }
    else {
        switch(questionType) {
            case 'true_false':
                const btnYes = hiddenIndices.includes('0') ? '' : `<button data-value="0" data-index="0" class="live-answer-btn p-4 rounded-lg text-xl text-center bg-white text-gray-800 hover:bg-indigo-100">ใช่ / ถูก</button>`;
                const btnNo = hiddenIndices.includes('1') ? '' : `<button data-value="1" data-index="1" class="live-answer-btn p-4 rounded-lg text-xl text-center bg-white text-gray-800 hover:bg-indigo-100">ไม่ใช่ / ผิด</button>`;
                optionsHTML = btnYes + btnNo;
                break;

            // ▼▼▼ [ส่วนที่แก้ไข: ใช้ data-value เพื่อรักษา Backslash] ▼▼▼
            case 'matching_item':
                hasSubmitButton = true;
                
                const dropdownItems = (q.allResponses || []).map(opt => {
                    // แปลง " เป็น HTML entity เพื่อไม่ให้ Attribute พัง
                    const safeValue = opt.replace(/"/g, '&quot;');
                    return `
                    <div class="p-3 border-b border-gray-100 hover:bg-indigo-50 cursor-pointer transition-colors text-lg text-gray-800"
                         data-value="${safeValue}"
                         onclick="window.selectSyncOption(this.getAttribute('data-value'))">
                        ${fqFractionDisplay(q,opt)}
                    </div>`;
                }).join('');

                optionsHTML = `
                <div class="w-full md:col-span-2 flex flex-col items-center gap-4 sync-custom-dropdown relative">
                    <input type="hidden" id="sync-matching-input" value="">

                    <button onclick="window.toggleSyncDropdown()" 
                            class="w-full max-w-lg p-4 border-2 border-gray-300 rounded-lg bg-white text-left flex justify-between items-center hover:border-indigo-500 focus:ring-2 focus:ring-indigo-200 transition-all shadow-sm">
                        <span id="sync-dropdown-display" class="text-gray-400 text-lg">-- เลือกคำตอบที่คู่กัน --</span>
                        <i class="fas fa-chevron-down text-gray-400"></i>
                    </button>

                    <div id="sync-dropdown-list" class="hidden absolute top-20 w-full max-w-lg bg-white border border-gray-300 rounded-lg shadow-xl max-h-60 overflow-y-auto z-50">
                        ${dropdownItems}
                    </div>

                    <button id="sync-submit-btn" class="bg-green-500 hover:bg-green-600 text-white font-bold py-3 px-8 rounded-lg text-xl mt-2">
                        <i class="fas fa-paper-plane mr-2"></i>ส่งคำตอบ
                    </button>
                </div>`;
                break;
            // ▲▲▲ [สิ้นสุดส่วนที่แก้ไข] ▲▲▲

            case 'multiple_choice':
            default:
                optionsHTML = (q.options || []).map((opt, i) => {
                    if (hiddenIndices.includes(String(i))) return '';
                    return `<button data-value="${i}" data-index="${i}" class="live-answer-btn p-4 rounded-lg text-xl text-center bg-white text-gray-800 hover:bg-indigo-100">${fqFractionDisplay(q,opt)}</button>`;
                }).join('');
                break;
        }
    }

    // --- [ส่วน Timer] ---
    let timerHTML = '';
    if (gameData.timerMode === 'per_question') {
        timerHTML = `<div class="my-4"><div id="sync-timer-bar-container" class="w-full bg-gray-200/50 rounded-full h-2.5"><div id="sync-timer-bar" class="bg-yellow-400 h-2.5 rounded-full" style="width: 100%; transition: width 0.5s linear 0s;"></div></div><p class="text-center text-sm text-yellow-300 mt-1">เหลือเวลา <span id="sync-timer-countdown" class="font-bold">${gameData.timerDuration}</span> วินาที</p></div>`;
    }
    
    // --- [Market & Inventory Logic] ---
    let marketAndInventoryHTML = '';
    const variant = gameData.gameVariant || 'classic';
    const isSecretScoreMode = ['reveal_at_end', 'anonymous_reveal_end', 'competition'].includes(variant);

    let wagerButtons = "";
            if (mkm293WagerAllowed(gameData) && !activePowerup) {
                 const canWager = Number(playerData.totalPoints)>0;
                 const wagerBtnClass = canWager ? "bg-yellow-400 text-yellow-900 hover:bg-yellow-500 shadow-md border-b-4 border-yellow-600 active:border-b-0 active:translate-y-1" : "bg-gray-400 text-gray-600 cursor-not-allowed border-b-4 border-gray-500 opacity-70";
                 const instantWagerBtnClass = canWager ? "bg-gradient-to-r from-red-500 to-pink-600 text-white shadow-md border-b-4 border-red-800 active:border-b-0 active:translate-y-1" : "bg-gray-400 text-gray-200 cursor-not-allowed border-b-4 border-gray-500 opacity-70";
                 const wagerDisabledAttr = canWager ? "" : "disabled";
                 
                 wagerButtons = `<button id="use-powerup-wagerMultiplier" class="${wagerBtnClass} py-1 px-3 rounded-lg font-bold transition-all flex flex-col items-center justify-center min-h-[54px]" ${wagerDisabledAttr}><span class="text-sm flex items-center gap-1">💰 เดิมพันเลือกเอง</span></button><button id="use-powerup-wagerMultiplier-instant" class="${instantWagerBtnClass} py-1 px-3 rounded-lg font-bold transition-all flex flex-col items-center justify-center min-h-[54px]" ${wagerDisabledAttr}><span class="text-sm flex items-center gap-1"><i class="fas fa-rocket"></i> เดิมพันทุ่มหมด</span></button>`;
            }
    if(isSecretScoreMode)wagerButtons=wagerButtons.replace(/<button id="use-powerup-wagerMultiplier".*?<\/button>/s,'');
    if (gameData.isBlackMarketEnabled === true && !isExamMode) {
        if (!isSecretScoreMode) {
            const playerPoints = playerData.totalPoints || 0;
            const playerPowerups = playerData.powerups || {};
             const inventoryButtons = [
                playerPowerups.buyTime > 0 ? `<button id="use-powerup-buyTime" class="powerup-btn bg-green-500 text-white py-1 px-3 rounded-full text-xs">⏳ ซื้อเวลา (${playerPowerups.buyTime})</button>` : '',
                playerPowerups.revealOptions > 0 ? `<button id="use-powerup-revealOptions" class="powerup-btn bg-purple-500 text-white py-1 px-3 rounded-full text-xs font-bold border-2 border-yellow-300 shadow-sm">👁️ เผยตัวเลือก (${playerPowerups.revealOptions})</button>` : '', 
                playerPowerups.cutOne > 0 ? `<button id="use-powerup-cutOne" class="powerup-btn bg-green-500 text-white py-1 px-3 rounded-full text-xs">✂️ ตัด 1 (${playerPowerups.cutOne})</button>` : '',
                playerPowerups.insurance > 0 ? `<button id="use-powerup-insurance" class="powerup-btn bg-green-500 text-white py-1 px-3 rounded-full text-xs">🛡️ ประกันภัย (${playerPowerups.insurance})</button>` : '',
                playerPowerups.fiftyFifty > 0 ? `<button id="use-powerup-fiftyFifty" class="powerup-btn bg-green-500 text-white py-1 px-3 rounded-full text-xs">🌗 50:50 (${playerPowerups.fiftyFifty})</button>` : '',
                playerPowerups.secondChance > 0 ? `<button id="use-powerup-secondChance" class="powerup-btn bg-green-500 text-white py-1 px-3 rounded-full text-xs">🔁 แก้ตัว (${playerPowerups.secondChance})</button>` : '',
            ].filter(Boolean).join(' ');
            
            const flagNameMarket = 'freeMarketEntryUsed_q' + qIndex + '_p' + currentPlayerOnDevice;
            const freeEntryUsed = !mkm29QuestionMarket(gameData)&&sessionStorage.getItem(flagNameMarket) === 'true';
            const canEnterMarket = mkm29QuestionMarket(gameData)||((playerPoints > 0) && (!freeEntryUsed || playerPoints >= 1));
            const marketBtnText = mkm29QuestionMarket(gameData)?`ตลาดมืด (${playerPoints} P)`:playerPoints === 0 ? `ตลาดมืด (0 P)` : (freeEntryUsed ? `ตลาดมืด (-1 P)` : `ตลาดมืด (${playerPoints} P)`);
            const marketBtnClass = canEnterMarket ? "bg-purple-600 text-white hover:bg-purple-700 shadow-md" : "bg-gray-400 text-gray-200 cursor-not-allowed opacity-70";
            const marketBtnDisabled = canEnterMarket ? "" : "disabled";

            let mainActionButtons = `<button id="open-market-btn" class="${marketBtnClass} py-2 px-4 rounded-lg font-semibold text-sm flex items-center min-h-[54px]" ${marketBtnDisabled}><i class="fas fa-store mr-2"></i> ${marketBtnText}</button>`;

            mainActionButtons += wagerButtons;
            marketAndInventoryHTML = `<div class="flex flex-col items-center gap-2 my-4 p-2 bg-black/20 rounded-lg"><div class="flex flex-wrap justify-center items-stretch gap-2 w-full">${mainActionButtons}</div><div class="flex flex-wrap gap-1 items-center justify-center mt-1">${inventoryButtons || ''}</div></div>`;
        }
    }
    if(!marketAndInventoryHTML&&wagerButtons)marketAndInventoryHTML='<div class="flex flex-wrap justify-center gap-2 my-4 p-2 bg-black/20 rounded-lg">'+wagerButtons+'</div>';
    
    // --- [Status Banners] ---
    let activePowerupHTML = '';
    if (playerData.isJinxed) activePowerupHTML += `<div class="w-full bg-gradient-to-r from-red-700 to-red-900 text-white text-center py-2 px-4 rounded-lg mb-3 shadow-lg animate-pulse border-2 border-red-400"><div class="text-xl font-bold flex items-center justify-center gap-2"><i class="fas fa-skull-crossbones"></i> <span>คุณโดนคำสาป!</span></div><p class="text-xs opacity-80">คะแนนติดลบ x2 ถ้าตอบผิด</p></div>`;
    if (playerData.isForcedConfident) activePowerupHTML += `<div class="w-full bg-gradient-to-r from-gray-700 to-gray-900 text-white text-center py-2 px-4 rounded-lg mb-3 shadow-lg animate-pulse border-2 border-gray-500"><div class="text-xl font-bold flex items-center justify-center gap-2"><i class="fas fa-ghost"></i> <span>ถูกบังคับมั่นใจ!</span></div><p class="text-xs opacity-80">ต้องเดิมพันด้วยความมั่นใจสูงสุด</p></div>`;
    if ((playerData.timeBonusThisQuestion || 0) > 0) activePowerupHTML += `<div class="w-full bg-gradient-to-r from-yellow-400 to-orange-500 text-white text-center py-2 px-4 rounded-lg mb-3 shadow-lg animate-pulse border-2 border-white/30"><div class="text-xl font-bold flex items-center justify-center gap-2"><i class="fas fa-clock fa-lg"></i><span>เวลาโบนัสทำงาน!</span></div><p class="text-sm opacity-90">+25% เวลาคิดเพิ่มพิเศษ</p></div>`;
    if (activePowerup) {
        if (activePowerup === 'wagerMultiplier') {
             const wagerText = isSecretScoreMode ? '🚀 คุณเดิมพันหมดหน้าตัก!' : '💰 โหมดเดิมพันทำงานอยู่!';
             activePowerupHTML += `<div class="w-full text-center py-3 px-4 rounded-lg bg-gradient-to-r from-yellow-400 to-yellow-600 text-black font-extrabold mb-3 animate-pulse border-4 border-yellow-200 shadow-lg text-xl transform scale-105">${wagerText} <span class="block text-sm mt-1 font-normal text-red-900">(ตอบถูก x2 / ตอบผิดเสียเงินเข้ากองกลาง!)</span></div>`;
        } else if (activePowerup === 'cutOne') { activePowerupHTML += `<div class="w-full bg-gradient-to-r from-green-400 to-emerald-600 text-white text-center py-2 px-4 rounded-lg mb-3 shadow-lg animate-pulse border-2 border-white/30"><div class="text-xl font-bold flex items-center justify-center gap-2"><i class="fas fa-cut fa-lg"></i> <span>ตัดตัวเลือกทำงาน!</span></div><p class="text-sm opacity-90">ตัวเลือกที่ผิด 1 ข้อถูกตัดออกแล้ว</p></div>`;
        } else if (activePowerup === 'fiftyFifty') { activePowerupHTML += `<div class="w-full bg-gradient-to-r from-purple-500 to-indigo-600 text-white text-center py-2 px-4 rounded-lg mb-3 shadow-lg animate-pulse border-2 border-white/30"><div class="text-xl font-bold flex items-center justify-center gap-2"><i class="fas fa-adjust fa-lg"></i> <span>50:50 ทำงาน!</span></div><p class="text-sm opacity-90">ตัดตัวเลือกผิดออก 2 ข้อ</p></div>`;
        } else if (activePowerup === 'secondChance') { activePowerupHTML += `<div class="w-full bg-gradient-to-r from-blue-400 to-cyan-500 text-white text-center py-2 px-4 rounded-lg mb-3 shadow-lg animate-pulse border-2 border-white/30"><div class="text-xl font-bold flex items-center justify-center gap-2"><i class="fas fa-undo-alt fa-lg"></i> <span>โอกาสครั้งที่สอง!</span></div><p class="text-sm opacity-90">ตอบผิดได้ 1 ครั้งโดยไม่เสียคะแนน</p></div>`;
        } else if (activePowerup === 'revealOptions') { activePowerupHTML += `<div class="w-full bg-gradient-to-r from-pink-500 to-rose-600 text-white text-center py-2 px-4 rounded-lg mb-3 shadow-lg animate-pulse border-2 border-white/30"><div class="text-xl font-bold flex items-center justify-center gap-2"><i class="fas fa-eye fa-lg"></i> <span>เผยตัวเลือก!</span></div><p class="text-sm opacity-90">แสดงตัวเลือกที่ซ่อนอยู่เรียบร้อย</p></div>`;
        } else if (activePowerup === 'insurance') { activePowerupHTML += `<div class="w-full bg-gradient-to-r from-gray-500 to-slate-600 text-white text-center py-2 px-4 rounded-lg mb-3 shadow-lg animate-pulse border-2 border-white/30"><div class="text-xl font-bold flex items-center justify-center gap-2"><i class="fas fa-shield-alt fa-lg"></i> <span>ประกันภัยทำงาน!</span></div><p class="text-sm opacity-90">ป้องกันการเสียคะแนนหากตอบผิด</p></div>`;
        } else { activePowerupHTML += `<div class="w-full text-center py-2 px-3 rounded-lg bg-yellow-500 text-black font-bold mb-3 animate-pulse shadow-md">${activePowerup} ทำงานอยู่!</div>`; }
    }

    let fireBannerHTML = '';
    if (!isSecretScoreMode && !isExamMode && gameData.shuffledQuiz.onetImportVersion!==2) {
        const currentStreak = playerData.correctStreak || 0;
        if (currentStreak >= 3) {
            fireBannerHTML = `<div class="w-full bg-gradient-to-r from-orange-500 to-red-600 text-white text-center py-2 px-4 rounded-lg mb-4 shadow-lg animate-pulse border-2 border-yellow-300"><div class="text-lg font-extrabold flex items-center justify-center gap-2"><i class="fas fa-fire text-yellow-200 text-2xl"></i><span>ON FIRE! คะแนน x2</span><i class="fas fa-fire text-yellow-200 text-2xl"></i></div></div>`;
        } else if (currentStreak > 0) {
            fireBannerHTML = `<div class="w-full text-center mb-4"><span class="text-xs font-bold text-orange-400 bg-black/20 px-2 py-1 rounded-full">🔥 Combo: ${currentStreak}/3</span></div>`;
        }
    }

    const potHTML = getCentralPotHTML(gameData);

    // --- [ปุ่มเปลี่ยนคนตอบ] ---
    let changeResponderBtnHTML = '';
    const pendingPlayers = localTeamPlayers.filter(name => gameData.players[name]?.answered !== true);
    if (localTeamPlayers.length > 1 && pendingPlayers.length > 1) {
        changeResponderBtnHTML = `
            <button id="switch-responder-btn" class="bg-white/20 hover:bg-white/30 text-white text-sm font-semibold px-3 py-2 rounded-lg flex items-center gap-2 transition-all border border-white/30 shadow-sm">
                <i class="fas fa-users"></i> เปลี่ยน
            </button>
        `;
    }

    // --- [Render HTML หลัก] ---
    const mathDraftKey=JSON.stringify([currentLiveGameId,qIndex,currentPlayerOnDevice]);
    const mathPrevious=liveGameView.querySelector('#sync-short-answer-input');
    const mathPreviousBox=mathPrevious?.closest('.mkm-math-field');
    const mathDraft=mathPreviousBox?.dataset.mkmDraftKey===mathDraftKey?{value:mathPrevious.value,mode:mathPreviousBox.dataset.mkmMode,caret:mathPrevious.selectionStart,end:mathPrevious.selectionEnd,more:mathPreviousBox.querySelector('details')?.open}:null;
    liveGameView.innerHTML = `
        <div class="sync19-game sync19-question-screen bg-indigo-700 text-white rounded-lg p-8 flex flex-col h-full">
            <div class="sync19-brand"><span></span>MKM QUIZ • Sync Mode</div>
            
            <div class="grid grid-cols-3 items-center mb-4 relative z-20">
                
                <div class="flex justify-start">
                    ${changeResponderBtnHTML}
                </div>

                <div class="flex justify-center">
                    <div class="bg-indigo-900/50 px-4 py-1.5 rounded-full border border-indigo-400/30 backdrop-blur-sm shadow-lg">
                        <span class="text-lg font-bold text-white whitespace-nowrap">
                            ข้อที่ <span class="text-yellow-300">${qIndex + 1}</span> / ${totalQuestions}
                        </span>
                    </div>
                </div>

                <div class="flex justify-end transform scale-90 origin-right">
                    ${potHTML}
                </div>
            </div>

            <p class="text-2xl font-bold text-center text-yellow-300 my-2 drop-shadow-md" data-mkm22-aura="${mkm22CanFeedback(gameData)?Math.min(3,Math.floor(mkm22Streak(playerData,qIndex-1)/3)):0}">${syncAvatarHTML(gameData,currentPlayerOnDevice,playerData,"med",true)} ตาของ: ${mkmNameHTML(currentPlayerOnDevice)}</p>
            
            ${fireBannerHTML} 
            ${timerHTML} 
            ${marketAndInventoryHTML} 
            
            <div class="flex-grow flex flex-col items-center justify-center">
                ${activePowerupHTML}
                <h2 class="sync19-question text-3xl font-bold mb-8 text-center leading-tight">${q.onetComplex?'เลือกตอบเชิงซ้อน':fqFractionDisplay(q,q.questionText || q.stem)}</h2>
                ${syncQuestionImageHTML(q, true)}
                <div class="sync-question-options w-full max-w-4xl grid grid-cols-1 md:grid-cols-2 gap-4">${optionsHTML}</div>
            </div>
        </div>
    `;
    
    if (window.MathJax?.typesetPromise) MathJax.typesetPromise([liveGameView]).catch(()=>{});

    const mathCurrent=liveGameView.querySelector('#sync-short-answer-input');
    const mathCurrentBox=mathCurrent?.closest('.mkm-math-field');
    if(mathCurrentBox){
        mathCurrentBox.dataset.mkmDraftKey=mathDraftKey;
        if(mathDraft){
            mathCurrent.value=mathDraft.value;
            if(mathDraft.mode==='native'){
                mathCurrentBox.dataset.mkmMode='native';mathCurrent.readOnly=false;mathCurrent.inputMode='text';
                mathCurrentBox.querySelector('.mkm-math-panel').hidden=true;
                mathCurrentBox.querySelectorAll('[data-mkm-toggle]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mkmToggle==='native')));
            }
            const more=mathCurrentBox.querySelector('details');if(more)more.open=!!mathDraft.more;
            try{mathCurrent.setSelectionRange(mathDraft.caret,mathDraft.end);}catch{}
        }
    }

    // --- [Function ส่งคำตอบ] ---
    function triggerSubmission(answerValue, question, gameData, playerName) {
        const confidenceEnabled = gameData.isConfidenceScoringEnabled === true;
        const qIndex = gameData.currentQuestionIndex;
        const flagName = `powerupUsed_q${qIndex}_p${playerName}`;
        const activePowerup = sessionStorage.getItem(flagName);
        const isWagerMode = activePowerup === 'wagerMultiplier' && mkm293WagerAllowed(gameData);
        const playerData = gameData.players[playerName];

        if (isWagerMode) {
            const isInstantWager = sessionStorage.getItem('instantWager') === 'true';
            if (isSecretScoreMode || isInstantWager) {
                const currentPoints = playerData.totalPoints || 0;
                sessionStorage.removeItem('instantWager'); 
                handleSyncAnswerSubmit(answerValue, question, gameData, playerName, false, currentPoints);
            } else {
                const wagerModal = document.getElementById('wager-modal');
                const slider = document.getElementById('wager-slider');
                const display = document.getElementById('wager-amount-display');
                const maxPointsEl = document.getElementById('wager-max-points');
                const currentPoints = playerData.totalPoints || 0;
                slider.max = currentPoints; slider.step = Number.isInteger(currentPoints)?"1":"any"; slider.value = currentPoints; display.textContent = currentPoints;
                maxPointsEl.textContent = currentPoints;
                slider.oninput = () => { display.textContent = slider.value; }; 
                const hiddenInput = document.getElementById('selected-answer-index-hidden-wager');
                hiddenInput.dataset.roomId=currentLiveGameId;
                hiddenInput.dataset.answerValue = answerValue;
                hiddenInput.dataset.question = JSON.stringify(question);
                hiddenInput.dataset.gameData = JSON.stringify(gameData);
                hiddenInput.dataset.playerName = playerName;
                wagerModal.classList.remove('hidden'); 
            }
        } else if (confidenceEnabled) { 
            document.getElementById('confidence-modal').dataset.currentMode = 'sync';
            const hiddenInput = document.getElementById('selected-answer-index-hidden');
            hiddenInput.dataset.answerValue = answerValue;
            hiddenInput.dataset.question = JSON.stringify(question);
            hiddenInput.dataset.gameData = JSON.stringify(gameData);
            hiddenInput.dataset.playerName = playerName;
            document.getElementById('confidence-modal').classList.remove('hidden');
        } else {
            handleSyncAnswerSubmit(answerValue, question, gameData, playerName, false, 0); 
        }
    }

    if (hasSubmitButton) {
        document.getElementById('sync-submit-btn').addEventListener('click', () => {
            if(q.onetComplex){const a=onetComplexRead(liveGameView,q,'synccx');if(a.includes('—')){showMessage('กรุณาตอบให้ครบทุกข้อความก่อนส่ง');return;}triggerSubmission(a,q,gameData,currentPlayerOnDevice);return;}
            const input = document.getElementById('sync-short-answer-input') || document.getElementById('sync-matching-select');
            
            // --- [ส่วนแก้ไข] ตรวจสอบค่าจาก input ทั้งสองแบบ ---
            let answerValue = '';
            if (input) {
                answerValue = input.value.trim();
            } else {
                const matchingInput = document.getElementById('sync-matching-input');
                if (matchingInput) answerValue = matchingInput.value;
            }

            if (answerValue === '') { showMessage("กรุณาเลือกหรือพิมพ์คำตอบก่อนครับ"); return; }
            triggerSubmission(answerValue, q, gameData, currentPlayerOnDevice);
        });
    } else {
        document.querySelectorAll('.live-answer-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                triggerSubmission(btn.dataset.value, q, gameData, currentPlayerOnDevice);
            });
        });
    }

    const switchBtn = document.getElementById('switch-responder-btn');
    if (switchBtn) {
        switchBtn.addEventListener('click', () => {
            showResponderSelectionModal(gameData);
        });
    }

    // --- Market Listeners ---
    if (gameData.isBlackMarketEnabled === true && !isSecretScoreMode) {
        const marketBtn = document.getElementById('open-market-btn');
        if (marketBtn) {
            marketBtn.addEventListener('click', () => {
                 const flagName = 'freeMarketEntryUsed_q' + qIndex + '_p' + currentPlayerOnDevice;
                 const freeEntryUsed = !mkm29QuestionMarket(gameData)&&sessionStorage.getItem(flagName) === 'true';
                 if (!freeEntryUsed) {
                     openBlackMarket(gameData, playerData);
                     sessionStorage.setItem(flagName, 'true');
                     if(!mkm29QuestionMarket(gameData))renderStudentSyncQuestionView(gameData);
                 } else {
                     if (playerData.totalPoints < 1) { showMessage("คุณมี Points ไม่พอ (ต้องใช้ 1P)"); return; }
                     showConfirmation("เข้าตลาดมืดครั้งต่อไปเสียค่าธรรมเนียม 1 Point ยืนยัน?", () => {
                         handlePayForMarketEntry(currentPlayerOnDevice, gameData, playerData);
                     });
                 }
            });
        }
        document.getElementById('use-powerup-buyTime')?.addEventListener('click', (e) => { e.target.disabled = true; handleUsePowerup(currentPlayerOnDevice, 'buyTime', q, gameData, playerData); });
        document.getElementById('use-powerup-cutOne')?.addEventListener('click', (e) => { e.target.disabled = true; handleUsePowerup(currentPlayerOnDevice, 'cutOne', q, gameData, playerData); });
        document.getElementById('use-powerup-insurance')?.addEventListener('click', (e) => { e.target.disabled = true; handleUsePowerup(currentPlayerOnDevice, 'insurance', q, gameData, playerData); });
        document.getElementById('use-powerup-fiftyFifty')?.addEventListener('click', (e) => { e.target.disabled = true; handleUsePowerup(currentPlayerOnDevice, 'fiftyFifty', q, gameData, playerData); });
        document.getElementById('use-powerup-secondChance')?.addEventListener('click', (e) => { e.target.disabled = true; handleUsePowerup(currentPlayerOnDevice, 'secondChance', q, gameData, playerData); });
        document.getElementById('use-powerup-revealOptions')?.addEventListener('click', (e) => { e.target.disabled = true; handleUsePowerup(currentPlayerOnDevice, 'revealOptions', q, gameData, playerData); });

    }
    if (mkm293WagerAllowed(gameData)) {
        document.getElementById('use-powerup-wagerMultiplier')?.addEventListener('click', (e) => { e.target.disabled = true; sessionStorage.setItem('instantWager', 'false'); handleUsePowerup(currentPlayerOnDevice, 'wagerMultiplier', q, gameData, playerData); });
        document.getElementById('use-powerup-wagerMultiplier-instant')?.addEventListener('click', (e) => { e.target.disabled = true; sessionStorage.setItem('instantWager', 'true'); handleUsePowerup(currentPlayerOnDevice, 'wagerMultiplier', q, gameData, playerData); });
    }
}

window.toggleSyncDropdown = function() {
    const list = document.getElementById('sync-dropdown-list');
    if (list) list.classList.toggle('hidden');
};

window.selectSyncOption = function(value) {
    // 1. อัปเดตค่าลงใน Hidden Input
    const input = document.getElementById('sync-matching-input');
    if (input) input.value = value;

    // 2. อัปเดตข้อความบนปุ่มแสดงผล
    const display = document.getElementById('sync-dropdown-display');
    if (display) {
        const item=Array.from(document.querySelectorAll('#sync-dropdown-list [data-value]')).find(el=>el.getAttribute('data-value')===value);
        display.innerHTML = item?.querySelector('.fq-fraction')?item.innerHTML.trim():value;
        display.classList.remove('text-gray-400');
        display.classList.add('text-gray-800', 'font-bold');
        // 3. สั่ง MathJax แปลงสูตรทันที
        if (window.MathJax) MathJax.typesetPromise([display]);
    }

    // 4. ปิด Dropdown
    document.getElementById('sync-dropdown-list').classList.add('hidden');
};

document.addEventListener('click', (e) => {
    if (!e.target.closest('.sync-custom-dropdown')) {
        const list = document.getElementById('sync-dropdown-list');
        if (list) list.classList.add('hidden');
    }
});

function showResponderSelectionModal(gameData) {
    const qIndex = gameData.currentQuestionIndex;
    const totalQuestions = gameData.shuffledQuiz.questions.length;
    
    // หาผู้เล่นในเครื่องที่ยังไม่ได้ตอบ
    const pendingPlayers = localTeamPlayers.filter(name => gameData.players[name]?.answered !== true);

    const listHTML = pendingPlayers.map(name => `
        <button class="w-full bg-white text-indigo-700 font-bold py-4 px-6 rounded-xl shadow-md hover:shadow-lg transition-all transform hover:scale-105 flex justify-between items-center group select-responder-btn" data-name="${name}">
            <span class="text-xl">${syncAvatarHTML(gameData,name,gameData.players?.[name],"med",true)} ${mkmNameHTML(name)}</span>
            <i class="fas fa-play-circle text-3xl text-indigo-400 group-hover:text-indigo-600 transition-colors"></i>
        </button>
    `).join('');

    const modalHTML = `
        <div id="responder-selection-overlay" class="sync19-responder fixed inset-0 bg-indigo-700 z-[999] flex flex-col items-center justify-center p-6 fade-in">
            
            <div class="bg-white/20 px-4 py-1 rounded-full mb-6">
                <span class="text-white text-sm">ข้อที่ ${qIndex + 1} / ${totalQuestions}</span>
            </div>

            <h2 class="text-4xl font-bold text-white mb-8 drop-shadow-md">ใครพร้อมตอบ?</h2>
            
            <div class="w-full max-w-md space-y-4">
                ${listHTML}
            </div>

            <button id="close-responder-overlay" class="mt-12 text-indigo-200 hover:text-white underline text-sm transition-colors">
                กลับไปตามลำดับปกติ
            </button>
        </div>
    `;

    // แทรก HTML เข้าไปใน body (เพื่อให้ทับทุกอย่าง)
    document.body.insertAdjacentHTML('beforeend', modalHTML);

    // Event Listeners
    document.querySelectorAll('.select-responder-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const selectedName = btn.dataset.name;
            switchPlayerOnDevice(selectedName, gameData);
            document.getElementById('responder-selection-overlay').remove();
        });
    });

    document.getElementById('close-responder-overlay').addEventListener('click', () => {
        document.getElementById('responder-selection-overlay').remove();
    });
}

function switchPlayerOnDevice(selectedName, gameData) {
    const newIndex = localTeamPlayers.indexOf(selectedName);
    if (newIndex !== -1) {
        localPlayerTurnIndex = newIndex;
        // เรียก render ใหม่ทันที
        renderStudentSyncQuestionView(gameData);
    }
}

const mkm293Submitting=new Set();
async function handleSyncAnswerSubmit(answerValue, question, gameData, playerName, isConfident, wagerAmount = 0) {
    if(!currentLiveGameId)return;
    const submitRoomId=currentLiveGameId;
    const submitKey=JSON.stringify([submitRoomId,gameData.currentQuestionIndex,playerName]);
    if(mkm293Submitting.has(submitKey))return;
    if((gameData.players[playerName]?.answers||[]).some(a=>a.questionIndex===gameData.currentQuestionIndex))return;
    mkm293Submitting.add(submitKey);
    document.querySelectorAll('.live-answer-btn, #sync-submit-btn').forEach(b => b.disabled = true);
    try {

    const qIndex = gameData.currentQuestionIndex;
    const playerData = gameData.players[playerName] || {}; 
    const isOnetMode = gameData.isOnetMode === true || gameData.shuffledQuiz.onetImportVersion===2;

    const questionType = question.questionType || gameData.shuffledQuiz.quizType;
    let isCorrect = false;
    let answerText = answerValue;

    // ตรวจคำตอบ (เหมือนเดิม)
    if(question.onetComplex)isCorrect=onetComplexCorrect(answerValue,question);
    else switch(questionType) {
        case 'true_false':
            const answerIndexTF = parseInt(answerValue); 
            const correctBool = (question.correctAnswer === true || String(question.correctAnswer).toLowerCase() === 'true');
            isCorrect = (answerIndexTF === 0 && correctBool) || (answerIndexTF === 1 && !correctBool);
            answerText = (answerIndexTF === 0) ? 'ใช่ / ถูก' : 'ไม่ใช่ / ผิด';
            break;
        case 'short_answer':
        case 'fill_in_no_choices':
            isCorrect = await gradeShortAnswer(answerValue, question);
            break;
        case 'matching_item':
            isCorrect = fqMatchingCorrect(question,answerValue);
            break;
        case 'multiple_choice':
        default:
            const answerIndexMC = parseInt(answerValue);
            isCorrect = (Number(answerIndexMC) === Number(question.correctAnswerIndex));
            if (question.options && question.options[answerIndexMC]) answerText = question.options[answerIndexMC];
            break;
    }

    // --- [LOGIC การให้คะแนนใหม่] ---
    let pointsForThisQuestion = 0;
    let baseStreak = playerData.correctStreak || 0;
    let newStreak = 0;

    // 1. หาน้ำหนักคะแนนของข้อนี้
    const weight = getQuestionWeight(gameData.shuffledQuiz, question);

    // 2. ตรวจสอบสถานะต่างๆ (Powerups, Wager, etc.)
    // O-NET Mode จะไม่มี Powerups แต่มี Wager/Confidence ได้
    const flagName = `powerupUsed_q${qIndex}_p${playerName}`;
    const localPowerup=sessionStorage.getItem(flagName), betAmount=Number(wagerAmount);
    const isWagerMode=mkm293WagerAllowed(gameData)&&Number.isFinite(betAmount)&&betAmount>0;
    if(Number(wagerAmount)!==0&&!isWagerMode)throw new Error('เดิมพันไม่ถูกต้องหรือไม่ได้เปิดใช้');
    const activePowerup=isWagerMode?'wagerMultiplier':(isOnetMode||localPowerup==='wagerMultiplier'?null:localPowerup);
    
    // Logic ทั่วไป
    const isInsurance = !isOnetMode && activePowerup === 'insurance';
    const isPoll = !isOnetMode && sessionStorage.getItem('pollUsedThisTurn') === 'true';
    const isJinxed = !isOnetMode && (playerData.isJinxed === true);
    const isForced = !isOnetMode && (playerData.isForcedConfident === true);

    if (activePowerup && activePowerup !== 'wagerMultiplier') baseStreak = 0;
    const isFireActive = baseStreak >= 3; 

    // --- คำนวณ Points (ใช้ Logic เดียวกับโหมดปกติ) ---
    if (isWagerMode) {
        if(betAmount>Number(playerData.totalPoints||0)+1e-9)throw new Error("P ไม่เพียงพอ กรุณาเลือกจำนวนใหม่");
        // เดิมพัน: ถูกได้เพิ่ม 2 เท่าของเงิน, ผิดเสียเงินเดิมพัน
        pointsForThisQuestion = isCorrect ? (betAmount * 2) : -betAmount;
    
    } else if (isPoll && !isCorrect) {
        pointsForThisQuestion = (isConfident || isForced) ? -(weight * 4) : -(weight * 2); // ปรับ penalty ตามน้ำหนัก
    
    } else if (isForced) {
        pointsForThisQuestion = isCorrect ? (weight * 2) : -weight;
    
    } else if (gameData.isConfidenceScoringEnabled) {
        // ใช้สูตร Ratio:
        // ถูก+มั่นใจ = น้ำหนัก * 2
        // ถูก+ไม่มั่นใจ = น้ำหนัก * 1
        // ผิด+มั่นใจ = น้ำหนัก * -1
        // ผิด+ไม่มั่นใจ = 0
        if (isCorrect) {
            pointsForThisQuestion = isConfident ? (weight * 2) : weight;
        } else {
            pointsForThisQuestion = isConfident ? -weight : 0;
        }
    } else {
        // โหมดธรรมดา (ไม่เปิดความมั่นใจ)
        pointsForThisQuestion = isCorrect ? weight : 0;
    }

    // Effect พิเศษ (ปิดใน O-NET)
    if (!isOnetMode && !isWagerMode) {
        if (isFireActive && pointsForThisQuestion > 0) pointsForThisQuestion *= 2; 
        if (isJinxed && !isCorrect && pointsForThisQuestion < 0) pointsForThisQuestion *= 2; 
        if (!isCorrect && isInsurance) pointsForThisQuestion = 0;
    }

    const isComboBreaker = activePowerup && activePowerup !== 'wagerMultiplier';
    if (isCorrect) newStreak = isComboBreaker ? 0 : (baseStreak + 1);

    // สร้าง Object บันทึก
    const answerRecord = {
        questionIndex: qIndex,
        questionId: question.id??String(qIndex),
        answer: answerValue, 
        answerText: answerText,
        isCorrect: isCorrect,
        originalQuestionText: question.questionText || question.stem,
        wasConfident: isConfident || false,
        pointsAwarded: pointsForThisQuestion,
        ...(mkm29Enabled(gameData)?{pzBase:isCorrect?weight*(gameData.isConfidenceScoringEnabled&&isConfident?2:1):0,pzTime:Date.now(),pzWeight:isCorrect?weight:0}:{}),
        powerupUsed: activePowerup,
        wagerAmount: isWagerMode?betAmount:0,
        
        wasJinxed: isJinxed,
        wasForced: isForced,
        usedPoll: isPoll,
        usedBuyTime: !isOnetMode && ((playerData.timeBonusThisQuestion || 0) > 0),
        streakActive: !isOnetMode && (baseStreak >= 3)
    };

    const playerRef = doc(db, `artifacts/${appId}/public/data/syncGames/${submitRoomId}/players`, playerName);
    const existingAnswers = playerData.answers || [];
    const otherAnswers = existingAnswers.filter(ans => ans.questionIndex !== qIndex);
    const newAnswersArray = [...otherAnswers, answerRecord];
    
    // คำนวณคะแนนดิบรวมใหม่ (Raw Score = Sum of Weights of correct answers)
    let newRawScore = 0;
    newAnswersArray.forEach(ans => {
        if (ans.isCorrect) {
            // ต้องหาคำถามของ ans นั้นๆ เพื่อรู้น้ำหนัก
            const qObj = gameData.shuffledQuiz.questions[ans.questionIndex];
            if (qObj) {
                const w = getQuestionWeight(gameData.shuffledQuiz, qObj);
                newRawScore += w;
            } else {
                newRawScore += 1; // Fallback
            }
        }
    });

    const updatePayload = {
        answers: newAnswersArray,
        score: newRawScore, // บันทึกเป็นคะแนนตามน้ำหนัก
        totalPoints: increment(pointsForThisQuestion),
        ...(mkm29Enabled(gameData)?{submittedAt:serverTimestamp()}:{}),
        answered: true,
        lastAnswerIndex: !question.onetComplex&&(questionType === 'multiple_choice' || questionType === 'true_false') ? parseInt(answerValue) : null,
        lastAnswerValue: answerText,
        isJinxed: false, isForcedConfident: false, timeBonusThisQuestion: 0,
        correctStreak: newStreak
    };

    if (!isOnetMode && sessionStorage.getItem('onSecondChance') === 'true') {
        sessionStorage.removeItem('onSecondChance');
    }
    
    if(currentLiveGameId!==submitRoomId)throw new Error('ห้องเกมเปลี่ยนแล้ว');
    if(isWagerMode){
        const roomRef=doc(db,`artifacts/${appId}/public/data/syncGames`,submitRoomId);
        await runTransaction(db,async tx=>{
            const room=(await tx.get(roomRef)).data();
            const player=(await tx.get(playerRef)).data();
            if(!room||!player||room.status!=='question'||room.currentQuestionIndex!==qIndex||!mkm293WagerAllowed(room))throw new Error('หมดเวลาส่งคำตอบแล้ว');
            const answers=player.answers||[];
            if(answers.some(a=>a.questionIndex===qIndex))return;
            if(!(Number(player.totalPoints||0)>=betAmount-1e-9))throw new Error('P ไม่พอ กรุณาเลือกจำนวนใหม่');
            const merged=[...answers,answerRecord];
            const score=merged.reduce((sum,a)=>sum+(a.isCorrect?(room.shuffledQuiz.questions[a.questionIndex]?getQuestionWeight(room.shuffledQuiz,room.shuffledQuiz.questions[a.questionIndex]):1):0),0);
            tx.update(playerRef,{...updatePayload,answers:merged,score,totalPoints:Number(player.totalPoints||0)+pointsForThisQuestion,correctStreak:isCorrect?(player.correctStreak||0)+1:0});
        });
    }else await updateDoc(playerRef, updatePayload);
    } catch (error) {
        console.error("Error submitting answer:", error);
        showMessage("ส่งคำตอบไม่สำเร็จ: "+(error?.message||"กรุณาลองใหม่"));
        document.querySelectorAll('.live-answer-btn, #sync-submit-btn').forEach(b => b.disabled = false);
    }finally{mkm293Submitting.delete(submitKey);}
}

const allMarketItems = [
    // --- Tier 1: Utilities (ไอเท็มพื้นฐาน) ---
    { id: 'buyTime', name: '⏳ ซื้อเวลา', price: 1, desc: 'เพิ่มเวลา +25% ของเวลาเริ่มต้นในข้อนี้ (สำหรับคุณ)' },
    { id: 'cutOne', name: '✂️ ตัด 1 ตัวเลือก', price: 2, desc: 'ตัดตัวเลือกที่ "ผิด" ออก 1 ข้อ' },

    // --- Tier 2: Strategic (ไอเท็มเชิงกลยุทธ์) ---
    { id: 'fiftyFifty', name: '🌗 50:50', price: 5, desc: 'ตัดตัวเลือกที่ "ผิด" ออก 2 ข้อ (เหลือ 1 ถูก 1 ผิด)' },

    // --- Tier 3: Game Changers (ไอเท็มเปลี่ยนเกม) ---
    { id: 'secondChance', name: '🔁 โอกาสครั้งที่สอง', price: 7, desc: 'ถ้าคุณตอบข้อนี้ผิด คุณจะได้เลือกตอบอีก 1 ครั้ง' },
	
    // [เพิ่มใหม่]
	{ id: 'revealOptions', name: '👁️ เผยตัวเลือก', price: 12, desc: 'เปลี่ยนโจทย์เติมคำ ให้กลายเป็นแบบเลือกตอบ (เฉพาะข้อที่มีตัวเลือกซ่อนอยู่)' }
];

function openBlackMarket(gameData, playerData) {
    let marketTimer = null;
    const modal = document.getElementById('black-market-modal');
    const listEl = document.getElementById('market-item-list');
    const pointsEl = document.getElementById('market-current-points');
    const timerBar = document.getElementById('market-timer-bar');
    
    const playerPoints = playerData.totalPoints || 0;
    pointsEl.textContent = playerPoints;
    
    // [1] ดึงข้อมูลคำถามปัจจุบันมาตรวจสอบ
    const qIndex = gameData.currentQuestionIndex;
    const currentQuestion = gameData.shuffledQuiz.questions[qIndex];
    const qType = currentQuestion.questionType || gameData.shuffledQuiz.quizType; // ดึงประเภทคำถาม
    
    // [2] ตรวจสอบว่ามีการจับเวลาหรือไม่ (สำหรับ Buy Time)
    const isTimerActive = gameData.timerMode === 'per_question';

    const itemsForSale = allMarketItems; 
    
    listEl.innerHTML = itemsForSale.map(item => {
        const hasEnoughPoints = playerPoints >= item.price;
        
        // === 1. Logic สำหรับการซื้อเวลา (Buy Time) ===
        if (item.id === 'buyTime') {
            const maxBuyable = hasEnoughPoints ? Math.floor(playerPoints / item.price) : 0;
            const canBuyAtAll = hasEnoughPoints && isTimerActive;
            
            let btnText = `ซื้อ (${item.price}P/อัน)`;
            let btnClass = canBuyAtAll ? 'bg-indigo-600 hover:bg-indigo-700' : 'bg-gray-400';
            
            if (!isTimerActive) {
                btnText = '<i class="fas fa-ban"></i> ไม่ได้จับเวลา';
                btnClass = 'bg-gray-300 text-gray-500 cursor-not-allowed border border-gray-300'; 
            }

            return `
            <div class="flex items-center justify-between p-3 border rounded-lg ${!canBuyAtAll ? 'bg-gray-100 opacity-70' : 'bg-white'}">
                <div>
                    <p class="font-semibold text-gray-800">${item.name}</p>
                    <p class="text-xs text-gray-500">${item.desc}</p>
                </div>
                <div class="flex items-center gap-2 shrink-0">
                    <input type="number" id="buy-time-quantity-input" 
                           class="w-16 p-2 border border-gray-300 rounded-lg text-sm text-center" 
                           value="1" min="1" max="${maxBuyable}" ${!canBuyAtAll ? 'disabled' : ''}>
                    <button 
                        class="buy-time-confirm-btn text-white font-semibold py-2 px-4 rounded-lg text-sm ${btnClass}"
                        data-item-id="${item.id}"
                        data-price="${item.price}"
                        ${!canBuyAtAll ? 'disabled' : ''}>
                        ${btnText}
                    </button>
                </div>
            </div>
            `;
        } 
        // === 2. Logic สำหรับไอเทมทั่วไป ===
        else {
            let isDisabled = !hasEnoughPoints;
            let btnClass = hasEnoughPoints ? 'bg-indigo-600 hover:bg-indigo-700' : 'bg-gray-400';
            let btnText = `ซื้อ (${item.price}P)`;

            // ▼▼▼ Logic: แช่แข็ง "เผยตัวเลือก" (ถ้าไม่มีตัวเลือกให้เผย) ▼▼▼
            if (item.id === 'revealOptions') {
                const hasHiddenOptions = currentQuestion.options && currentQuestion.options.length > 0;
                const isFillInType = (qType === 'short_answer' || qType === 'fill_in_no_choices');
                
                if (!hasHiddenOptions || !isFillInType) {
                    isDisabled = true;
                    btnClass = 'bg-gray-300 text-gray-500 cursor-not-allowed border border-gray-300';
                    btnText = '<i class="fas fa-ban"></i> ใช้ไม่ได้';
                }
            }

            // ▼▼▼ Logic: แช่แข็ง "ตัดตัวเลือก" และ "50:50" (ถ้าเป็นโจทย์เติมคำ) ▼▼▼
            if (item.id === 'cutOne' || item.id === 'fiftyFifty') {
                // ถ้าเป็นโจทย์พิมพ์ตอบ หรือ ไม่มีตัวเลือกในข้อมูล -> ห้ามตัด
                const isShortAnswer = (qType === 'short_answer' || qType === 'fill_in_no_choices');
                const hasOptions = currentQuestion.options && currentQuestion.options.length > 0;

                if (isShortAnswer || !hasOptions) {
                    isDisabled = true;
                    btnClass = 'bg-gray-300 text-gray-500 cursor-not-allowed border border-gray-300';
                    btnText = '<i class="fas fa-ban"></i> ไม่มีตัวเลือก';
                }
            }
            
            return `
            <div class="flex items-center justify-between p-3 border rounded-lg ${isDisabled ? 'bg-gray-100 opacity-70' : 'bg-white'}">
                <div>
                    <p class="font-semibold text-gray-800">${item.name}</p>
                    <p class="text-xs text-gray-500">${item.desc}</p>
                </div>
                <button 
                    class="buy-item-btn text-white font-semibold py-2 px-4 rounded-lg text-sm shrink-0 ${btnClass}"
                    data-item-id="${item.id}"
                    data-price="${item.price}"
                    ${isDisabled ? 'disabled' : ''}>
                    ${btnText}
                </button>
            </div>
            `;
        }
    }).join('');

    if(mkm29QuestionMarket(gameData)){
        const section=document.createElement('div');section.className='p-3 border rounded-xl bg-indigo-50 text-indigo-900';
        section.innerHTML='<div class="font-bold">🎭 ไอเทมตัวละคร • สินค้าหมุนทุก 3 ข้อ</div><p class="text-sm mt-1">เลือกได้ 1 ไอเทมต่อข้อ ไม่กระทบคะแนนเรียน</p><button type="button" class="w-full bg-purple-600 text-white rounded-lg font-bold p-3 mt-2">ดูไอเทมตัวละคร</button><div class="font-semibold mt-4">ตัวช่วยตอบคำถามเดิม</div>';
        section.querySelector('button').onclick=()=>{clearTimeout(marketTimer);modal.classList.add('hidden');void mkm29OpenQuestionMarket(gameData,playerData.name);};listEl.prepend(section);
    }
    modal.classList.remove('hidden');

    timerBar.style.transition = 'none';
    timerBar.style.width = '100%';
    setTimeout(() => {
        timerBar.style.transition = 'width 60s linear'; 
        timerBar.style.width = '0%';
    }, 50); 
    
    marketTimer = setTimeout(() => {
        modal.classList.add('hidden');
    }, 60000); 

    document.getElementById('close-market-btn').onclick = () => {
        clearTimeout(marketTimer);
        modal.classList.add('hidden');
    };
    
    listEl.querySelectorAll('.buy-item-btn').forEach(btn => {
        btn.onclick = (e) => {
            const itemId = e.target.dataset.itemId;
            const price = parseInt(e.target.dataset.price, 10);
            clearTimeout(marketTimer);
            modal.classList.add('hidden');
            handleBuyItem(playerData.name, itemId, price, 1,gameData.currentQuestionIndex,mkm29QuestionMarket(gameData)); 
        };
    });
    
    listEl.querySelectorAll('.buy-time-confirm-btn').forEach(btn => {
        btn.onclick = (e) => {
            const itemId = e.target.dataset.itemId;
            const price = parseInt(e.target.dataset.price, 10);
            const quantityInput = document.getElementById('buy-time-quantity-input');
            const quantity = parseInt(quantityInput.value, 10);
            const maxBuyable = parseInt(quantityInput.max, 10);

            if (!quantity || quantity < 1) {
                showMessage("กรุณาระบุจำนวนที่ถูกต้อง (อย่างน้อย 1 ชิ้น)");
                return;
            }
            if (quantity > maxBuyable) {
                showMessage(`คุณมี Points ไม่พอ (ซื้อได้สูงสุด ${maxBuyable} ชิ้น)`);
                return;
            }
            
            clearTimeout(marketTimer);
            modal.classList.add('hidden');
            handleBuyItem(playerData.name, itemId, price, quantity,gameData.currentQuestionIndex,mkm29QuestionMarket(gameData)); 
        };
    });
}

async function handleBuyItem(playerName,itemId,price,quantity=1,round=null,unified=false) {
    // [แก้ไข] เปลี่ยนเป้าหมายเป็น Player Subcollection
    const playerRef = doc(db, `artifacts/${appId}/public/data/syncGames/${currentLiveGameId}/players`, playerName);
    
    try {
        await runTransaction(db, async (transaction) => {
            let marketRoom=null;if(unified){const g=marketRoom=(await transaction.get(doc(db,mkm29RoomPath(currentLiveGameId,false)))).data();if(!g||g.status!=='question'||g.currentQuestionIndex!==round||!g.isBlackMarketEnabled)throw Error('ปิดตลาดมืดแล้ว');const def=allMarketItems.find(x=>x.id===itemId);if(!def||def.price!==price||!Number.isSafeInteger(quantity)||quantity<1||(itemId!=='buyTime'&&quantity!==1))throw Error('รายการไม่ถูกต้อง');}
            const playerDoc = await transaction.get(playerRef);
            if (!playerDoc.exists()) throw "ไม่พบข้อมูลผู้เล่น";
            if(unified&&(!mkm29QuestionTimeOK(marketRoom,false,playerDoc.data())||(playerDoc.data().answers||[]).some(a=>a.questionIndex===round)))throw Error("หมดเวลาซื้อหรือส่งคำตอบแล้ว");
            
            const currentPoints = playerDoc.data().totalPoints || 0;
            const totalCost = price * quantity;
            
            if (currentPoints < totalCost) {
                throw "มี Points ไม่เพียงพอ";
            }
            
            const updatePayload = {};
            // [แก้ไข] ตัด prefix 'players.name' ออก
            updatePayload[`totalPoints`] = increment(-totalCost); 
            updatePayload[`powerups.${itemId}`] = increment(quantity); 
            
            transaction.update(playerRef, updatePayload);
        });
        
        showMessage(`ซื้อ "${itemId}" x${quantity} สำเร็จ!`);
        
    } catch (error) {
        console.error("Buy Item failed: ", error);
        showMessage(typeof error === 'string' ? error : error.message||"เกิดข้อผิดพลาดในการซื้อ");
    }
}

async function handlePayForMarketEntry(playerName, gameData, playerData) {
    // [แก้ไข] เปลี่ยนเป้าหมายเป็น Player Subcollection
    const playerRef = doc(db, `artifacts/${appId}/public/data/syncGames/${currentLiveGameId}/players`, playerName);
    
    try {
        await runTransaction(db, async (transaction) => {
            const playerDoc = await transaction.get(playerRef);
            if (!playerDoc.exists()) throw "ไม่พบข้อมูลผู้เล่น";
            
            const currentPoints = playerDoc.data().totalPoints || 0;
            
            if (currentPoints < 1) throw "มี Points ไม่เพียงพอ (ต้องใช้ 1P)";
            
            const updatePayload = {};
            // [แก้ไข] ตัด prefix 'players.name' ออก
            updatePayload[`totalPoints`] = increment(-1); 
            transaction.update(playerRef, updatePayload);
        });
        
        const updatedPlayerData = { ...playerData, totalPoints: (playerData.totalPoints || 0) - 1 };
        openBlackMarket(gameData, updatedPlayerData); 
        
    } catch (error) {
        console.error("Market entry payment failed:", error);
        showMessage(typeof error === 'string' ? error : "เกิดข้อผิดพลาดในการเข้าตลาดมืด");
    }
}

const audioCtx = new (window.AudioContext || window.webkitAudioContext)();

function playSystemSound(type) {
    // ต้องสั่ง resume เพราะบาง Browser บล็อกเสียงอัตโนมัติ
    if (audioCtx.state === 'suspended') audioCtx.resume();
    
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain);
    gain.connect(audioCtx.destination);

    const now = audioCtx.currentTime;
    
    if (type === 'correct') {
        // เสียงติ๊ง! (สูงใส)
        osc.type = 'sine';
        osc.frequency.setValueAtTime(600, now);
        osc.frequency.exponentialRampToValueAtTime(1200, now + 0.1);
        gain.gain.setValueAtTime(0.1, now); // ลดความดังลงหน่อย (0.1)
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.5);
        osc.start(now);
        osc.stop(now + 0.5);
    } else if (type === 'incorrect') {
        // เสียงแอ๊ด... (ต่ำทุ้ม)
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(150, now);
        osc.frequency.exponentialRampToValueAtTime(100, now + 0.2);
        gain.gain.setValueAtTime(0.1, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.3);
        osc.start(now);
        osc.stop(now + 0.3);
    } else if (type === 'powerup') {
        // เสียงวิ้งๆ (ใช้ไอเทม)
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(300, now);
        osc.frequency.linearRampToValueAtTime(600, now + 0.1);
        gain.gain.setValueAtTime(0.1, now);
        gain.gain.linearRampToValueAtTime(0.01, now + 0.3);
        osc.start(now);
        osc.stop(now + 0.3);
    }
}

function onetMaxThrough(quiz,index){return quiz.questions.slice(0,index+1).reduce((sum,q)=>sum+getQuestionWeight(quiz,q),0);}

function onetWeightedAnswers(quiz,answers){return answers.reduce((sum,a)=>sum+(a.isCorrect&&quiz.questions[a.questionIndex]?getQuestionWeight(quiz,quiz.questions[a.questionIndex]):0),0);}

function onetComplexCorrect(value,q){
    if(typeof value!=='string'||!q?.onetComplex?.statements?.length)return false;
    const parts=value.split(' / ');
    return parts.length===q.onetComplex.statements.length && parts.every((v,i)=>v===(q.onetComplex.statements[i].answer?'ใช่':'ไม่ใช่'));
}

function onetComplexRead(root,q,prefix){
    return q.onetComplex.statements.map((_,i)=>root.querySelector(`input[name="${prefix}_${i}"]:checked`)?.value || '—').join(' / ');
}

function onetComplexHTML(q,quiz,prefix,preview=false,answer=null){
    const g=q.onetComplex, parts=typeof answer==='string'?answer.split(' / '):[];
    return `<section class="col-span-full w-full bg-white text-gray-800 border rounded-lg p-4 text-left"><div class="text-sm font-bold text-teal-700 mb-2">เลือกตอบเชิงซ้อน • ${getQuestionWeight(quiz,q)} คะแนน • ถูกครบทุกข้อความเท่านั้น</div>${onetGroupHeading(g,q)}<div class="overflow-x-auto"><table class="w-full border-collapse text-sm md:text-base"><thead><tr class="bg-indigo-50"><th class="border p-2 text-left">ข้อความ</th><th class="border p-2">ใช่</th><th class="border p-2">ไม่ใช่</th></tr></thead><tbody>${g.statements.map((st,i)=>`<tr><td class="border p-2">${g.number}.${i+1} ${fqFractionDisplay(q,st.text)}${answer!==null?`<div class="text-xs ${parts[i]===(st.answer?'ใช่':'ไม่ใช่')?'text-green-700':'text-red-700'}">ตอบ: ${['ใช่','ไม่ใช่'].includes(parts[i])?parts[i]:'ไม่ได้ตอบ'}</div>`:''}</td>${['ใช่','ไม่ใช่'].map(v=>`<td class="border p-2 text-center">${preview?(v===(st.answer?'ใช่':'ไม่ใช่')?'✓':'—'):`<input type="radio" class="w-5 h-5 accent-indigo-600" name="${prefix}_${i}" value="${v}" aria-label="${g.number}.${i+1} ${v}">`}</td>`).join('')}</tr>`).join('')}</tbody></table></div></section>`;
}

function onetGroupHeading(g,question=null) {
    const table = g.table?.length ? `<table class="w-full border-collapse my-3 text-sm">${g.table.map((r,i)=>`<tr>${(r.cells||[r.left,r.right]).map(c=>i===0?`<th class="border p-2 bg-blue-50 text-left">${c}</th>`:`<td class="border p-2">${c}</td>`).join('')}</tr>`).join('')}</table>`:'';
    return `<p class="font-bold mb-2">${g.number}. ${fqFractionDisplay(question,g.text)}</p>${table}${g.imageCode?`<div class="flex justify-center">${g.imageCode}</div>`:''}`;
}

function renderOnetGroup(g,members,quiz,preview=false) {
    const weight=getQuestionWeight(quiz,'true_false');
    return `<section class="mb-6 p-4 border rounded-lg bg-gray-50"><div class="flex justify-between text-xs text-indigo-700 font-semibold mb-2"><span>เลือกตอบเชิงซ้อน</span><span>${members.length*weight} คะแนน (${weight} คะแนน/ข้อความ)</span></div>${onetGroupHeading(g)}<div class="overflow-x-auto"><table class="w-full border-collapse"><thead><tr class="bg-indigo-50"><th class="text-left border p-2">ข้อความ</th><th class="border p-2">ใช่</th><th class="border p-2">ไม่ใช่</th></tr></thead><tbody>${members.map(({item,idx})=>`<tr><td class="border p-2">${item.onetNumber} ${item.onetStatement}</td>${[true,false].map(v=>`<td class="border text-center p-2">${preview?(item.correctAnswer===v?'✓':'—'):`<label class="inline-flex min-w-10 min-h-10 items-center justify-center cursor-pointer"><input class="w-5 h-5 accent-indigo-600" type="radio" name="question${idx}" value="${v}" aria-label="ข้อ ${item.onetNumber} ${v?'ใช่':'ไม่ใช่'}"></label>`}</td>`).join('')}</tr>`).join('')}</tbody></table></div></section>`;
}

async function onetTypeset(el) {
    try {
        if (!window.MathJax?.typesetPromise && !window.MathJax?.startup?.promise) {
            const script = document.getElementById('MathJax-script');
            if(script && document.readyState !== 'complete') await new Promise(resolve=>{script.addEventListener('load',resolve,{once:true});script.addEventListener('error',resolve,{once:true});setTimeout(resolve,5000);});
        }
        if(window.MathJax?.startup?.promise) await window.MathJax.startup.promise;
        if(window.MathJax?.typesetPromise) await window.MathJax.typesetPromise([el]);
    } catch(e){console.warn('MathJax:',e);}
}

const cardEscape = s => String(s??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));

function cardQuestionType(g){const q=g.shuffledQuiz.questions[g.currentQuestionIndex];return q.onetComplex?'complex':q.questionType||g.shuffledQuiz.quizType||'multiple_choice';}

function cardChoices(g){
    const q=g.shuffledQuiz.questions[g.currentQuestionIndex],t=cardQuestionType(g);
    if(t==='complex'||t==='true_false')return ['ใช่ / ถูก','ไม่ใช่ / ผิด'];
    if(t==='matching_item')return q.allResponses||[];
    if(t==='short_answer'||t==='fill_in_no_choices')return [];
    return q.options||[];
}

function cardLiveTimestampMs(ts){
    if(ts==null)return null;
    let n=null;
    try{
        if(typeof ts.toMillis==='function')n=ts.toMillis();
        else if(typeof ts.toDate==='function')n=ts.toDate().getTime();
        else if(typeof ts==='number')n=ts;
        else if(typeof ts==='string')n=Date.parse(ts);
        else if(Number.isFinite(ts.seconds))n=ts.seconds*1000+(Number(ts.nanoseconds)||0)/1e6;
    }catch{}
    return Number.isFinite(n)?n:null;
}

function cardLiveTimeLabel(ms){
    if(ms===null)return 'กำลังซิงก์...';
    const sec=Math.max(0,Math.ceil(ms/1000));
    return String(Math.floor(sec/60)).padStart(2,'0')+':'+String(sec%60).padStart(2,'0');
}

const kc$=id=>document.getElementById('kc-'+id);

let kcFavorites=[],kcEditingKey=null,kcShare=null,kcOpenedFrom=null,kcModalRole=null;

function kcHttpsURL(input){
    const raw=typeof input==='string'?input.trim():'';
    if(!raw||raw.length>1500||/[\u0000-\u001f\u007f]/.test(raw))return null;
    let u;
    try{u=new URL(raw);}catch{return null;}
    return u.protocol==='https:'&&!u.username&&!u.password&&!u.port?u:null;
}

function kcJoinTarget(input){
    const raw=typeof input==='string'?input.trim():'',digits=raw.replace(/[ \t]/g,'');
    if(/^\d{4,12}$/.test(digits))return {pin:digits,url:'https://kahoot.it/?pin='+digits};
    const u=kcHttpsURL(raw);
    if(!u||!['kahoot.it','www.kahoot.it'].includes(u.hostname))return null;
    const pin=u.searchParams.get('pin')||'';
    // Official join links can contain a PIN or a challenge/join path.
    const hasPin=/^\d{4,12}$/.test(pin);
    const hasPath=/^\/(challenge|join|game)\/[^/]+(?:\/[^/]+)*\/?$/i.test(u.pathname);
    if(!hasPin&&!hasPath)return null;
    if(hasPin&&!hasPath&&!/^\/?$/.test(u.pathname))return null;
    return {pin:hasPin?pin:'',url:u.href};
}

function kcSetStatus(id,message='',error=false){
    const el=kc$(id);if(!el)return;
    el.textContent=message;el.classList.toggle('text-red-700',error);el.classList.toggle('text-indigo-700',!error);
}

function kcOpenJoin(url){
    const a=document.createElement('a');a.href=url;a.target='_blank';a.rel='noopener noreferrer';
    a.style.display='none';document.body.append(a);a.click();a.remove();
}

function kcOpenModal(role){
    if(currentMode!==role)return;
    kcOpenedFrom=document.activeElement;kcModalRole=role;
    if(kc$('admin-panel'))kc$('admin-panel').hidden=true;kc$('student-panel').hidden=role!=='student';
    kc$('subheading').textContent='เข้าเล่นเกมจริงบน Kahoot';
    kc$('modal').hidden=false;
    {kcSetStatus('student-status');kc$('student-ready').hidden=true;kc$('student-input').focus();}
    ;
}

function kcCloseModal(){
    kc$('modal').hidden=true;kcModalRole=null;
    if(kcOpenedFrom?.isConnected)kcOpenedFrom.focus();kcOpenedFrom=null;
}

function kcSetup(){kc$('student-open')?.addEventListener('click',()=>srPinPad('kahoot'));kc$('close')?.addEventListener('click',kcCloseModal);kc$('modal')?.addEventListener('click',e=>{if(e.target===kc$('modal'))kcCloseModal();});document.addEventListener('keydown',e=>{if(kc$('modal')&&!kc$('modal').hidden&&e.key==='Escape'){e.preventDefault();kcCloseModal();}});kc$('join-form')?.addEventListener('submit',e=>{e.preventDefault();const target=kcJoinTarget(kc$('join-input').value);if(target)kcOpenJoin(target.url);else kcSetStatus('join-status','กรุณากรอก PIN หรือลิงก์เข้าร่วมที่ถูกต้อง',true);});
kc$('student-form')?.addEventListener('submit',e=>{
        e.preventDefault();;
        const target=kcJoinTarget(kc$('student-input').value);
        if(!target){kc$('student-ready').hidden=true;kcSetStatus('student-status','กรุณากรอก Game PIN ของ Kahoot (4–12 หลัก) หรือลิงก์เข้าร่วม https://kahoot.it/...',true);return;}
        kcSetStatus('student-status','เปิดหน้าร่วมเล่นทางการของ Kahoot ในแท็บใหม่');
        kc$('student-ready').hidden=false;kc$('student-link').href=target.url;
        kc$('student-fallback').textContent=target.pin?'หากหน้า Kahoot ไม่กรอก PIN อัตโนมัติ ให้ใส่ '+target.pin+' แล้วทำตามขั้นตอนบน Kahoot':'หากไม่ได้เปิดแท็บใหม่ ให้กดปุ่มด้านล่าง';
        kcOpenJoin(target.url);
    });
kc$('student-input')?.addEventListener('input',()=>{kc$('student-ready').hidden=true;kcSetStatus('student-status');});
}

kcSetup();

let FQ_SOURCE;let mkm28FormulaJob;async function mkm28LoadFormula(){if(FQ_SOURCE)return FQ_SOURCE;if(!mkm28FormulaJob)mkm28FormulaJob=import('./modules/formula-engine.js').then(m=>FQ_SOURCE=m.FQ_SOURCE).catch(e=>{mkm28FormulaJob=null;throw e;});return mkm28FormulaJob;}

function fqPlain(html){
 let s=String(html??'');
 s=s.replace(/<span class="frac[^"]*">\s*<span class="frac-num">([^<]*)<\/span>\s*<span class="frac-den">([^<]*)<\/span>\s*<\/span>/gi,'$1/$2');
 s=s.replace(/<span class="algebra-roots-fraction">\s*<span>([^<]*)<\/span>\s*<span>([^<]*)<\/span>\s*<\/span>/gi,'($1/$2)');
 s=s.replace(/<sup>([^<]*)<\/sup>/gi,(_,t)=>/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻]/.test(t)?t:'^('+t+')');
 s=s.replace(/<br\s*\/?\s*>|<\/div>|<\/p>|<\/li>/gi,'\n').replace(/<[^>]+>/g,'');
 return s.replace(/&nbsp;/gi,' ').replace(/&lt;/gi,'<').replace(/&gt;/gi,'>').replace(/&amp;/gi,'&').replace(/&#39;/g,"'").replace(/&quot;/gi,'"').split('\n').map(x=>x.replace(/\s+/g,' ').trim()).filter(Boolean).join('\n').trim();
}

function fqEscape(s){return String(s??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');}

function fqEq(s){return String(s??'').replace(/[๐-๙]/g,x=>String(x.charCodeAt(0)-0xe50)).replace(/[−–—]/g,'-').replace(/×/g,'*').replace(/÷/g,'/').replace(/\s+/g,'').toLowerCase();}

function fqNumeric(s){const t=fqEq(s).replace(/,/g,'');if(/^[+-]?\d+(?:\.\d+)?$/.test(t))return Number(t);const m=t.match(/^([+-]?\d+)\/([+-]?\d+)$/);return m&&Number(m[2])!==0?Number(m[1])/Number(m[2]):null;}

function fqEquivalent(a,b){if(fqEq(a)===fqEq(b))return true;const x=fqNumeric(a),y=fqNumeric(b);return x!==null&&y!==null&&Number.isFinite(x)&&Number.isFinite(y)&&Math.abs(x-y)<1e-10*Math.max(1,Math.abs(y));}

function fqCorrectMeta(meta,answer,input){
 const raw=String(input??'').trim().replace(/[๐-๙]/g,c=>String(c.charCodeAt(0)-0x0e50));if(!raw||raw.length>250)return false;
 const s=fqEq(raw);
 if(meta?.kind==='fast'){
  const m=raw.match(/=\s*([+-]?\d+)\s*$/);if(m&&Number(m[1])!==meta.target)return false;const expr=raw.replace(/\s*=\s*[+-]?\d+\s*$/,'');return FQ_SOURCE.validateFast(expr,meta.digits,meta.target,meta.variant).ok;
 }
 if(meta?.kind==='direct'){
  try{return FQ_SOURCE.validateDirect(meta.direct,raw)||fqEq(raw)===fqEq(answer);}catch{return fqEq(raw)===fqEq(answer);}
 }
 if(meta?.kind==='operator'){return s.replace(/[|,;，、]/g,'')===fqEq(answer).replace(/[|,;，、]/g,'');}
 if(meta?.kind==='base')return /^[0-9ab]+$/i.test(s)&&s.replace(/^0+(?=.)/,'')===fqEq(answer).replace(/^0+(?=.)/,'');
 if(meta?.kind==='roman'||meta?.kind==='text')return s===fqEq(answer);
 if(meta?.kind==='reduced'){const norm=x=>fqEq(x).replace(/^\+/,'');return norm(raw)===norm(answer);}
 if(meta?.kind==='time'){
  const norm=x=>fqEq(x).replace(/น\.?$/, '').replace(/^0(?=\d:)/,'');return norm(raw)===norm(answer)||fqEquivalent(raw,answer);
 }
 return fqEquivalent(raw,answer);
}

function fqGrade(question,input){const m=question?.formulaAnswer;return !!m&&fqCorrectMeta(m.meta,m.answer,input);}

function fqFractionDisplay(question,value){
    if(typeof value==='string'){value=mkm275RepairMathText(value,!!question?.mkm275Generated&&!question?.formulaGenerated);const fraction=mkm275FractionHTML(value);if(fraction!==null)return fraction;}
    if(!question?.formulaGenerated||typeof value!=='string'||!value.includes('/')||value.includes('class="fq-fraction"'))return value;
    // Skip HTML tag attributes, comments, and existing MathJax math. No new TeX or external dependency.
    const protectedParts=/(<!--[^]*?-->|<[^>]*>|\\\([^]*?\\\)|\\\[[^]*?\\\]|\$\$[^]*?\$\$|\$[^$\n]+\$)/g;
    return value.split(protectedParts).map((part,i)=>i%2?part:part.replace(/(^|[^\dA-Za-z./:])(\d+)([ \t]*\/[ \t]*)(\d+)(?![\dA-Za-z./:])/g,(_,prefix,num,slash,den)=>{
        // Keep the slash in textContent for existing matching/answer logic and clipboard text.
        return prefix+'<span class="fq-fraction" style="display:inline-grid;grid-template-rows:auto auto;vertical-align:middle;text-align:center;line-height:1.06;font-size:.94em;position:relative;white-space:nowrap;margin:0 .12em"><span style="border-bottom:.072em solid currentColor;padding:.02em .22em .07em">'+num+'</span><span style="position:absolute;opacity:0;pointer-events:none;left:0;top:0;width:1px;overflow:hidden">'+slash+'</span><span style="padding:.07em .22em .02em">'+den+'</span></span>';
    })).join('');
}

function fqFractionRadioChoices(question,name){
    if(!question?.formulaGenerated||!question.allResponses?.some(x=>fqFractionDisplay(question,x)!==x))return null;
    return question.allResponses.map((resp,i)=>'<div><input type="radio" id="fq-match-'+name+'-'+i+'" name="'+name+'" value="'+fqEscape(fqPlain(resp))+'" class="mr-2 accent-indigo-600" required><label for="fq-match-'+name+'-'+i+'">'+fqFractionDisplay(question,resp)+'</label></div>').join('');
}

function fqMatchingCorrect(question,value){return question?.formulaGenerated?fqPlain(value)===fqPlain(question.correctResponse):value===question.correctResponse;}

function fqStartTimed(button){
 const root=button.closest('[data-fq-timed]');if(!root||button.disabled)return;
 let payload;try{payload=JSON.parse(decodeURIComponent(root.dataset.fqTimed));}catch{return;}
 if(!['flash','memory'].includes(payload?.kind)||!Array.isArray(payload.frames)||payload.frames.length<1||payload.frames.length>15||payload.frames.some(x=>typeof x!=='string'||x.length>300))return;
 const disp=root.querySelector('.fq-timed-display'),after=root.querySelector('.fq-timed-after');
 if(!disp||!after)return;button.disabled=true;button.hidden=true;disp.hidden=false;
 let i=0;
 const advance=()=>{if(!root.isConnected)return;
   if(i>=payload.frames.length){disp.textContent='หมดเวลาแสดงตัวเลข';after.hidden=false;return;}
   disp.innerHTML=fqFractionDisplay({formulaGenerated:true},fqEscape(payload.frames[i]));let ms=i===0?payload.firstMs:payload.stepMs;i++;
   setTimeout(advance,Math.max(400,Math.min(15000,Number(ms)||1200)));
 };
 advance();
}

function fqSetup(){document.addEventListener("click",e=>{const b=e.target.closest?.(".fq-timed-start");if(b){e.preventDefault();e.stopPropagation();fqStartTimed(b);}},true); }

let srState=null;

const srPath=id=>'artifacts/'+appId+'/public/data/liveGames/'+id;

const srUid=()=>auth.currentUser?.uid||null;

const srE=cardEscape;



const srAvatarKinds=srAvatarCatalog.characters.map(c=>[c.id,c.name,0]);

const mkm27AvatarById=new Map(srAvatarCatalog.characters.map(c=>[c.id,c]));

const mkm27KindById=new Map(srAvatarKinds.map(c=>[c[0],c]));

const srAvatarColors=[
 ['สีต้นฉบับ','#f2b699','#ffe8db'],['น้ำตาล','#b98a64','#f5d7a5'],['ครีม','#fff0dc','#fff9ed'],['ทอง','#f6b757','#fff0c7'],
 ['ม่วง','#b3a0e9','#ede5ff'],['ฟ้า','#8fc8ee','#e6f4ff'],['เขียว','#96d6a2','#ddf5d9'],['น้ำเงิน','#5e78ae','#edf5ff'],
 ['ชมพู','#f0a7ca','#ffe5ed'],['เทา','#aeb9ca','#f2f5fa']
];

const srAvatarExtras=[['none','ไม่ใส่'],['crown','มงกุฎ'],['cap','หมวก'],['glasses','แว่นตา'],['bow','โบว์'],['headphones','หูฟัง'],['star','ดาว'],['scarf','ผ้าพันคอ'],['flower','ดอกไม้'],['visor','แว่นอวกาศ']];

const srAvatarFaces=[['smile','ยิ้ม'],['happy','ร่าเริง'],['wink','ขยิบตา'],['surprise','ตกใจ'],['sleep','ง่วง']];

const srAvatarBgs=[['ฟ้า','#d8e6ff'],['มิ้นต์','#c8f4e1'],['เหลือง','#fff0bd'],['ชมพู','#ffdfe9'],['ม่วง','#e5dcff'],['เทา','#e5e9f0'],['ส้ม','#ffdfc7'],['คราม','#bcc9fc']];

function srAvatarHash(seed){let h=2166136261;for(const c of String(seed??'')){h=Math.imul(h^c.codePointAt(0),16777619);}return h>>>0;}

function srAvatarNormalize(value,seed=''){
    const hash=srAvatarHash(seed),v=value&&typeof value==='object'?value:{};
    const kind=mkm27KindById.get(v.kind)||srAvatarKinds[hash%srAvatarKinds.length];
    const valid=(n,arr)=>Number.isInteger(n)&&n>=0&&n<arr.length;
    return {kind:kind[0],color:valid(v.color,srAvatarColors)?v.color:kind[2],extra:srAvatarExtras.some(x=>x[0]===v.extra)?v.extra:'none',face:srAvatarFaces.some(x=>x[0]===v.face)?v.face:'smile',bg:valid(v.bg,srAvatarBgs)?v.bg:(hash>>>5)%srAvatarBgs.length};
}

function srAvatarRandom(){return {kind:srAvatarKinds[Math.floor(Math.random()*srAvatarKinds.length)][0],color:Math.floor(Math.random()*srAvatarColors.length),extra:srAvatarExtras[Math.floor(Math.random()*srAvatarExtras.length)][0],face:srAvatarFaces[Math.floor(Math.random()*srAvatarFaces.length)][0],bg:Math.floor(Math.random()*srAvatarBgs.length)};}

function srAvatarHTML(value,seed='',size='med'){
 const v=srAvatarNormalize(value,seed),c=mkm27AvatarById.get(v.kind),[x,y,w,h]=c.face;
 const tile=c.page===2?c.tile:c.index,rows=c.page===2?15:11;
 const bg=srAvatarBgs[v.bg][1],cls=['small','med','large'].includes(size)?size:'med';
 const filters=['none','sepia(.2) saturate(1.15) hue-rotate(22deg)','saturate(.58) brightness(1.09)','saturate(1.5) hue-rotate(35deg)','hue-rotate(245deg)','hue-rotate(175deg)','hue-rotate(85deg)','hue-rotate(205deg) saturate(1.35)','hue-rotate(310deg)','grayscale(.82)'];
 return '<span class="rav rav-v18 rav-'+cls+'" role="img" aria-label="'+srE(c.name)+'" data-page="'+(c.page||1)+'" data-kind="'+v.kind+'" data-extra="'+v.extra+'" data-face="'+v.face+'" data-eye="'+c.style+'" style="--av-bg:'+bg+';--av-x:'+(tile%12/11*100)+'%;--av-y:'+(Math.floor(tile/12)/(rows-1)*100)+'%;--av-filter:'+filters[v.color]+';--av-fx:'+(x/160*100)+'%;--av-fy:'+(y/160*100)+'%;--av-fw:'+(w/160*100)+'%;--av-fh:'+(h/160*100)+'%;--av-shift-x:'+((x-80)/160*100)+'%;--av-shift-y:'+((y-75)/160*100)+'%;--av-phase:-'+((c.index%13)*.37).toFixed(2)+'s"><span class="rav-character"><span class="rav-sprite"></span><span class="rav-face-v18"><span class="rav-eye-v18 left"></span><span class="rav-eye-v18 right"></span><span class="rav-cheek-v18 left"></span><span class="rav-cheek-v18 right"></span><span class="rav-mouth-v18"></span></span><span class="rav-extra"></span></span></span>';
}

function srAvatarLoad(seed){try{const a=localStorage.getItem('mkm-race-avatar-v1');return srAvatarNormalize(a?JSON.parse(a):null,seed);}catch{return srAvatarNormalize(null,seed);}}

function srAvatarSave(a){try{localStorage.setItem('mkm-race-avatar-v1',JSON.stringify(srAvatarNormalize(a)));}catch{}}

const srAvatarTabs=[['kind','ตัวละคร'],['color','สีตัว'],['extra','เครื่องประดับ'],['face','สีหน้า'],['bg','พื้นหลัง']];

function srAvatarMakerHTML(){return '<div class="sr-maker"><div class="sr-preview"><div id="sr-avatar-preview"></div><div class="sr-preview-info"><div id="sr-avatar-name" class="sr-preview-name">ตัวละครของคุณ</div><button id="sr-avatar-random" class="sr-random" type="button">🎲 สุ่มตัวละคร</button></div></div><div><h3 class="sr-maker-title">แต่งตัวละคร</h3><div class="sr-maker-tabs" role="tablist">'+srAvatarTabs.map(([id,n])=>'<button class="sr-tab" type="button" data-tab="'+id+'" role="tab" aria-selected="'+(id==='kind')+'">'+n+'</button>').join('')+'</div><div id="sr-avatar-filters" class="sr-avatar-filters"><select id="sr-avatar-group" aria-label="หมวดตัวละคร"><option value="all">ทั้งหมด ('+srAvatarKinds.length+')</option>'+srAvatarCatalog.groups.map((g,i)=>'<option value="'+i+'">'+srE(g)+' ('+srAvatarCatalog.characters.filter(c=>c.group===i).length+')</option>').join('')+'</select><input id="sr-avatar-search" type="search" placeholder="ค้นหาตัวละคร" aria-label="ค้นหาตัวละคร"><div id="sr-avatar-count" role="status"></div></div><div id="sr-avatar-options" class="sr-maker-grid" role="group" aria-label="ตัวเลือกตัวละคร"></div></div></div>';}

function srAvatarMaker(root,initial,seed=''){
 let current=srAvatarNormalize(initial,seed),tab='kind',observer=null,values=[];
 const $=id=>root.querySelector('#'+id), group=$('sr-avatar-group'),search=$('sr-avatar-search'),grid=$('sr-avatar-options');
 const options=()=>{if(tab==='kind'){const g=group.value,t=search.value.trim().toLowerCase();return srAvatarCatalog.characters.filter(c=>(g==='all'||String(c.group)===g)&&(!t||c.name.toLowerCase().includes(t)||c.id.includes(t))).map(c=>[c.id,c.name]);}return tab==='extra'?srAvatarExtras:tab==='face'?srAvatarFaces:tab==='color'?srAvatarColors.map((x,i)=>[i,x[0]]):srAvatarBgs.map((x,i)=>[i,x[0]]);};
 const change=value=>{const next={...current,[tab]:value};if(tab==='kind'&&value!==current.kind)next.color=0;return srAvatarNormalize(next,seed);};
 const placeholder='<span class="rav rav-small mkm27-avatar-placeholder" aria-hidden="true"></span>';
 const paint=button=>{
   const choice=values[Number(button.dataset.opt)],slot=button.querySelector('.mkm27-avatar-slot');
   if(!choice||!slot)return;
   const html=srAvatarHTML(change(choice[0]),seed,'small');
   if(slot._mkm27Art!==html){slot.innerHTML=html;slot._mkm27Art=html;}
 };
 const unpaint=button=>{const slot=button.querySelector('.mkm27-avatar-slot');if(slot&&slot._mkm27Art){slot.innerHTML=placeholder;slot._mkm27Art=null;}};
 const preview=()=>{
   $('sr-avatar-preview').innerHTML=srAvatarHTML(current,seed,'large');
   $('sr-avatar-name').textContent=srAvatarCatalog.characters.find(c=>c.id===current.kind).name;
 };
 const refreshSelection=()=>{
   preview();
   for(const button of grid.querySelectorAll('.sr-option')){
     const choice=values[Number(button.dataset.opt)];if(!choice)continue;
     const selected=String(current[tab]===choice[0]);
     if(button.getAttribute('aria-pressed')!==selected)button.setAttribute('aria-pressed',selected);
     if(button.querySelector('.mkm27-avatar-slot')?._mkm27Art)paint(button);
   }
 };
 const draw=()=>{
  if(observer){observer.disconnect();observer=null;}
  preview();
  root.querySelectorAll('.sr-tab').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.tab===tab)));
  $('sr-avatar-filters').hidden=tab!=='kind';
  values=options();const top=grid.scrollTop;$('sr-avatar-count').textContent=values.length+' ตัวละคร';
  const lazy=tab==='kind'&&typeof IntersectionObserver==='function';
  grid.innerHTML=values.map(([value,label],i)=>'<button type="button" class="sr-option" data-opt="'+i+'" aria-pressed="'+(current[tab]===value)+'" title="'+srE(label)+'"><span class="mkm27-avatar-slot">'+(lazy?placeholder:srAvatarHTML(change(value),seed,'small'))+'</span><span>'+srE(label)+'</span></button>').join('')||'<p class="sr-avatar-empty">ไม่พบตัวละครที่ค้นหา</p>';
  grid.scrollTop=top;
  const buttons=grid.querySelectorAll('.sr-option');
  if(lazy){
    const watcher=new IntersectionObserver(entries=>{
      if(observer!==watcher)return;
      if(!grid.isConnected){watcher.disconnect();return;}
      for(const entry of entries){
        if(entry.isIntersecting)paint(entry.target);
        else if(entry.target!==document.activeElement)unpaint(entry.target);
      }
    },{root:grid,rootMargin:'140px 0px',threshold:0});
    observer=watcher;
    for(const button of buttons)watcher.observe(button);
  }else for(const button of buttons)button.querySelector('.mkm27-avatar-slot')._mkm27Art=button.querySelector('.mkm27-avatar-slot').innerHTML;
 };
 // One delegated click handler instead of 300 callbacks per grid draw.
 grid.onclick=e=>{
  const button=e.target.closest?.('.sr-option');
  if(!button||!grid.contains(button))return;
  const choice=values[Number(button.dataset.opt)];if(!choice)return;
  current=change(choice[0]);refreshSelection();paint(button);
 };
 grid.onfocusin=e=>{const button=e.target.closest?.('.sr-option');if(button&&grid.contains(button))paint(button);};
 group.onchange=()=>{search.value='';grid.scrollTop=0;draw();};search.oninput=()=>{grid.scrollTop=0;draw();};
 root.querySelectorAll('.sr-tab').forEach(b=>b.onclick=()=>{if(srAvatarTabs.some(t=>t[0]===b.dataset.tab)){tab=b.dataset.tab;grid.scrollTop=0;draw();}});
 $('sr-avatar-random').onclick=()=>{current=srAvatarRandom();tab='kind';group.value=String(srAvatarCatalog.characters.find(c=>c.id===current.kind).group);search.value='';grid.scrollTop=0;draw();};
 draw();return {getValue:()=>({...current})};
}

function mkmGivenName(value){
 const full=String(value??'').trim().replace(/\s+/g,' ');
 if(!full)return '';
 const without=full.replace(/^(?:เด็ก\s*ชาย|เด็ก\s*หญิง|นางสาว|นาง\s*สาว|นาย|นาง|ด\s*\.\s*[ชญ]\s*\.|น\s*\.\s*ส\s*\.|คุณ\s+|Mr\.?\s+|Mrs\.?\s+|Ms\.?\s+)/iu,'').trim();
 return (without||full).split(/\s+/)[0];
}

function mkmNameHTML(value){return srE(mkmGivenName(value));}

function mkmRosterLabel(name,roster=[]){
 const first=mkmGivenName(name);
 // Only when first names collide, distinguish roster entries without exposing surnames.
 return first+(roster.filter(n=>mkmGivenName(n)===first).length>1?' (เลขที่ '+(roster.indexOf(name)+1)+')':'');
}

function mkmRaceName(g,name){return g?.raceJoinMode==='nickname'?srE(name):mkmNameHTML(name);}

function mkmAvatarsOn(g){return g?.showAvatars!==false;}

function mkmRaceAvatar(g,avatar,seed,size){return mkmAvatarsOn(g)?srAvatarHTML(avatar,seed,size):'';}

let syncAvatarDraft=null;

function syncAvatarDefault(name){return srAvatarNormalize(null,'sync:'+name);}

function syncAvatarChosen(id,name){return syncAvatarDraft?.gameId===id&&syncAvatarDraft.chosen.has(name)?srAvatarNormalize(syncAvatarDraft.chosen.get(name),'sync:'+name):null;}

function syncAvatarHTML(g,name,p,size='small',privateView=false,displayStage='play'){
 if(!mkmAvatarsOn(g))return '';
 const resultView=displayStage==='dashboard'||displayStage==='podium';
 const masked=!privateView&&!resultView&&['anonymous','anonymous_reveal_end'].includes(g?.gameVariant)&&g?.isAnonymousRevealed!==true;
 const avatar=masked?{kind:'ghost',color:0,extra:'none',face:'smile',bg:5}:p?.avatar||g?.players?.[name]?.avatar||syncAvatarDefault(name);
 return '<span class="sync-avatar-inline sync-avatar-'+size+'">'+srAvatarHTML(avatar,masked?'anonymous':'sync:'+name,size)+'</span>';
}

function syncAvatarLocalRoster(g){return '<div class="sync-avatar-roster">'+localTeamPlayers.map(n=>'<div>'+syncAvatarHTML(g,n,g.players?.[n],'med',true)+'<span>'+mkmNameHTML(n)+'</span></div>').join('')+'</div>';}

function syncAnonEnabled(g){return ['anonymous','anonymous_reveal_end'].includes(g?.gameVariant);}

function syncAliasKey(v){return String(v??'').normalize('NFKC').trim().replace(/\s+/g,' ').toLocaleLowerCase('th');}

function syncAliasValidate(value,name,aliases){
 const alias=String(value??'').normalize('NFC').trim().replace(/\s+/g,' ');
 if(!alias||Array.from(alias).length>24)throw Error('ตั้งชื่อเล่น 1–24 ตัวอักษร หรือกดสุ่มชื่อ');
 if(/[<>&\p{Cc}\p{Cf}]/u.test(alias))throw Error('ชื่อเล่นมีอักขระที่ไม่รองรับ');
 const key=syncAliasKey(alias);
 if(Object.keys(aliases).some(n=>syncAliasKey(n)===key||syncAliasKey(mkmGivenName(n))===key))throw Error('ไม่ควรใช้ชื่อจริงของนักเรียนในโหมดไม่ระบุตัวตน');
 if(Object.entries(aliases).some(([n,v])=>n!==name&&syncAliasKey(v)===key))throw Error('ชื่อเล่นนี้มีคนใช้แล้ว กรุณาเลือกชื่ออื่น');
 return alias;
}

function syncAliasChanges(id,names){
 if(syncAvatarDraft?.gameId!==id||!syncAvatarDraft.anonymous)return new Map();
 return new Map(names.filter(n=>syncAvatarDraft.aliases.has(n)).map(n=>[n,syncAvatarDraft.aliases.get(n)]));
}

function syncAliasMerged(g,changes){
 if(!syncAnonEnabled(g))throw Error('ห้องนี้ไม่ใช่โหมดไม่ระบุตัวตนแล้ว');
 if(g.status!=='lobby')throw Error('ครูเริ่มเกมแล้ว ไม่สามารถเปลี่ยนชื่อเล่นได้');
 const aliases={...(g.playerNicknames||{})};
 // Validate against the full room (including other pending names in this same join).
 for(const [name,value] of changes){
  if(!Object.prototype.hasOwnProperty.call(aliases,name))throw Error('ไม่พบชื่อในรายชื่อห้อง');
  const alias=syncAliasValidate(value,name,aliases);
  Object.defineProperty(aliases,name,{value:alias,enumerable:true,writable:true,configurable:true});
 }
 return aliases;
}

function syncAliasDraftMap(d){return Object.fromEntries([...Object.entries(d.originalAliases),...d.aliases]);}

function syncAliasRandom(name,aliases){
 const choices=ANONYMOUS_NAMES.filter(n=>{try{return syncAliasValidate(n,name,aliases)&&syncAliasKey(n)!==syncAliasKey(aliases[name]);}catch{return false;}});
 if(choices.length)return choices[Math.floor(Math.random()*choices.length)];
 for(let i=1;i<=10000;i++){try{return syncAliasValidate('ดาวดวงที่ '+i,name,aliases);}catch{}}
 return '';
}

function syncAvatarSetup(id,players={},g={}){
 document.getElementById('sync-avatar-picker')?.remove();
 syncAvatarDraft=null;
 const avatars=mkmAvatarsOn(g),anonymous=syncAnonEnabled(g);
 if(!avatars&&!anonymous)return;
 const d={gameId:id,chosen:new Map(),existing:players||{},anonymous,originalAliases:{...(g.playerNicknames||{})},aliases:new Map()};
 syncAvatarDraft=d;
 const list=document.getElementById('team-student-list');if(!list)return;
 const panel=document.createElement('section');panel.id='sync-avatar-picker';panel.hidden=true;list.insertAdjacentElement('afterend',panel);
 const draw=()=>{
  if(!panel.isConnected||syncAvatarDraft!==d)return;
  panel.hidden=!orderedPlayerSelection.length;
  panel.innerHTML='<div class="sync-avatar-heading">'+(avatars?'ตัวละครของผู้เล่น':'ชื่อเล่นของผู้เล่น')+' <small>'+ (anonymous?'ใช้ชื่อสุ่มเดิม หรือเลือกชื่อเล่นเองได้':'เลือกแต่งได้ตามต้องการ')+'</small></div>'+orderedPlayerSelection.map((name,i)=>'<div class="sync-avatar-choice">'+(avatars?syncAvatarHTML({},name,{avatar:syncAvatarChosen(id,name)||d.existing?.[name]?.avatar},'med',true):'')+'<span class="mkm23-identity"><b>'+mkmNameHTML(name)+'</b>'+(anonymous?'<small>ชื่อเล่น: '+srE(d.aliases.get(name)||d.originalAliases[name]||'ชื่อสุ่มของระบบ')+'</small>':'')+'</span><button type="button" class="sync-avatar-edit" data-i="'+i+'">'+(avatars?(anonymous?'แต่งตัว / ชื่อเล่น':'แต่งตัวละคร'):'ตั้งชื่อเล่น')+'</button></div>').join('');
  panel.querySelectorAll('.sync-avatar-edit').forEach(b=>b.onclick=()=>{
   const name=orderedPlayerSelection[Number(b.dataset.i)];if(!name)return;
   const original=d.originalAliases[name]||'',current=d.aliases.get(name)||original;
   const aliasHTML=anonymous?'<section class="mkm23-alias-box"><label for="mkm23-alias">✨ ชื่อเล่นในโหมดไม่ระบุตัวตน</label><div class="mkm23-alias-row"><input id="mkm23-alias" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="72" value="'+srE(current)+'" placeholder="ตั้งชื่อเล่น 1–24 ตัวอักษร"><button type="button" id="mkm23-alias-random">🎲 สุ่มชื่อ</button></div><div class="mkm23-alias-note"><span>ใช้ชื่อเล่นแทนชื่อจริงในช่วงไม่ระบุตัวตน</span><button type="button" id="mkm23-alias-reset">ใช้ชื่อเดิม</button></div><small id="mkm23-alias-error" role="status" aria-live="polite"></small></section>':'';
   const root=srPanel((avatars?'แต่งตัวละคร':'ตั้งชื่อเล่น')+' — '+mkmGivenName(name),aliasHTML+(avatars?srAvatarMakerHTML():'')+'<div class="sr-join-actions"><button id="sr-enter" class="sr-primary" type="button">'+(anonymous?'บันทึก'+(avatars?'ชื่อและตัวละคร':'ชื่อเล่น'):'บันทึกตัวละคร')+'</button></div>',{join:true});
   const maker=avatars?srAvatarMaker(root,syncAvatarChosen(id,name)||d.existing?.[name]?.avatar||syncAvatarDefault(name),'sync:'+name):null;
   const input=root.querySelector('#mkm23-alias'),err=root.querySelector('#mkm23-alias-error');
   if(input){
    input.oninput=()=>{err.textContent='';input.removeAttribute('aria-invalid');};
    root.querySelector('#mkm23-alias-reset').onclick=()=>{input.value=original;input.oninput();};
    root.querySelector('#mkm23-alias-random').onclick=()=>{const next=syncAliasRandom(name,syncAliasDraftMap(d));if(next){input.value=next;input.oninput();}};
   }
   root.querySelector('#sr-enter').onclick=()=>{
    if(syncAvatarDraft!==d)return;
    if(input){
     try{
      const raw=input.value.trim();
      if(!raw||raw===original)d.aliases.delete(name);
      else d.aliases.set(name,syncAliasValidate(raw,name,syncAliasDraftMap(d)));
     }catch(e){err.textContent=e.message;input.setAttribute('aria-invalid','true');input.focus();return;}
    }
    if(maker)d.chosen.set(name,maker.getValue());
    root.remove();draw();
   };
  });
 };
 d.redraw=draw;
 list.querySelectorAll('input[name="team_player"]').forEach(cb=>cb.addEventListener('change',draw));draw();
}

async function srSetAvatar(s,avatar){
    const uid=s.playerId;if(!uid||uid!==srUid())throw Error('บัญชีผู้เล่นเปลี่ยนไป');
    const normalized=srAvatarNormalize(avatar,uid),ref=doc(db,srPath(s.id));
    return runTransaction(db,async tx=>{
        const g=(await tx.get(ref)).data(),p=g?.players?.[uid];
        if(!g||g.status!=='lobby'||p?.status!=='active')throw Error('ครูเริ่มเกมแล้ว ไม่สามารถเปลี่ยนตัวละครได้');
        tx.update(ref,{players:{...g.players,[uid]:{...p,avatar:normalized}}});
        return {...g,players:{...g.players,[uid]:{...p,avatar:normalized}}};
    });
}

function srEditAvatar(s){
    if(srState!==s||s.g.status!=='lobby')return;
    const p=s.g.players?.[s.playerId],root=srPanel('แต่งตัวละคร',srAvatarMakerHTML()+'<div class="sr-join-actions"><button id="sr-enter" class="sr-primary" type="button">บันทึกตัวละคร</button><p id="sr-join-msg" class="mt-2 text-sm text-red-600" role="status"></p></div>',{join:true}),maker=srAvatarMaker(root,p?.avatar,s.playerId);
    root.dataset.raceAvatarEdit='1';const b=root.querySelector('#sr-enter');b.onclick=async()=>{if(b.disabled)return;b.disabled=true;try{const a=maker.getValue(),g=await srSetAvatar(s,a);srAvatarSave(a);root.remove();if(srState===s&&s.g.status==='lobby'&&s.g.players?.[s.playerId])srApplyGame(s,{...s.g,players:{...s.g.players,[s.playerId]:{...s.g.players[s.playerId],avatar:g.players[s.playerId].avatar}}});}catch(e){root.querySelector('#sr-join-msg').textContent=e.message;b.disabled=false;}};
}

const srModeLabel=m=>({nickname:'ตั้งชื่อเล่นเอง',roster:'เลือกชื่อจากรายชื่อ',card:'บัตร QR / OMR'}[m]||'');

function srBase(g,q){return [0,1000,2000].includes(q?.racePoints)?q.racePoints:([0,1000,2000].includes(g.racePoints)?g.racePoints:1000);}

function srTs(t){return cardLiveTimestampMs(t);}

function srRank(players){return Object.entries(players||{}).filter(([,p])=>p.status!=='inactive').sort((a,b)=>(b[1].score||0)-(a[1].score||0)||a[1].name.localeCompare(b[1].name,'th'));}

function srPanel(title,body,options={}){
    document.getElementById('sr-modal')?.remove();
    const root=document.createElement('div');root.id='sr-modal';root.className='fixed inset-0 bg-black/80 flex items-center justify-center p-4 backdrop-blur-sm';
    root.style.zIndex='99999';
    root.innerHTML='<div class="sr-dialog '+(options.pin?'sr-pin-dialog':options.join?'sr-join-dialog':'w-full max-w-md')+'" role="dialog" aria-modal="true" aria-labelledby="sr-modal-title"><header class="sr-dialog-header"><button id="sr-x" type="button" aria-label="ปิด">×</button><h2 id="sr-modal-title">'+srE(title)+'</h2>'+(options.subtitle?'<p>'+srE(options.subtitle)+'</p>':'')+'</header><div class="'+(options.pin?'sr-pin-body':'sr-modal-body')+'">'+body+'</div></div>';
    document.body.append(root);root.querySelector('#sr-x').onclick=()=>root.remove();return root;
}

function mkmMathField(fieldHTML,compact=false,keepRequired=false){
 const mode='math';
 const field=fieldHTML.replace(/^(<|\s*<)(input|textarea)\b([^>]*?)>/i,(whole,start,tag,attrs)=>{
   attrs=attrs.replace(/\s+(?:inputmode|autocomplete|autocapitalize|spellcheck|aria-label|enterkeyhint)\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi,'');
   return start+tag+attrs+' data-mkm-answer="1" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="คำตอบแบบทดสอบ" data-lpignore="true" data-1p-ignore="true" inputmode="'+'none'+'" '+(!keepRequired?'readonly':'')+'>';
 });
 const key=(label,value,cls='')=>'<button type="button" class="mkm-math-key '+cls+'" data-mkm-key="'+srE(value)+'" aria-label="'+srE(label)+'">'+srE(label)+'</button>';
 const keys=[['7','7'],['8','8'],['9','9'],['⌫','back','mkm-math-delete'],['4','4'],['5','5'],['6','6'],['−','-','mkm-math-op'],['1','1'],['2','2'],['3','3'],['/','/','mkm-math-op'],['0','0'],['.','.'],[',',','],['%','%','mkm-math-op']].map(a=>key(...a)).join('');
 const more=[['+','+'],['×','×'],['÷','÷'],['=','='],['(', '('],[')', ')'],['^','^'],['√','√'],['π','π'],['x','x'],[':',':'],['เว้นวรรค',' ','mkm-math-space']].map(a=>key(...a)).join('');
 return '<div class="mkm-math-field" data-mkm-mode="'+mode+'" data-mkm-required="'+(keepRequired?'1':'0')+'">'+field+'<div class="mkm-math-toolbar"><button type="button" data-mkm-toggle="math" aria-pressed="'+true+'" class="mkm-math-tab">▦ แป้นคณิตศาสตร์</button><button type="button" data-mkm-toggle="native" aria-pressed="'+false+'" class="mkm-math-tab">ก / ABC</button><button type="button" data-mkm-key="clear" class="mkm-math-clear">ล้าง</button></div><div class="mkm-math-panel" '+(compact?'hidden':'')+'><div class="mkm-math-grid">'+keys+'</div><details class="mkm-math-more"><summary>เครื่องหมายเพิ่มเติม</summary><div class="mkm-math-grid">'+more+'</div></details></div></div>';
}

function mkmMathEditValue(value,start,end,key,maxLength=300){
 value=String(value??'');start=Number.isInteger(start)?Math.max(0,Math.min(start,value.length)):value.length;end=Number.isInteger(end)?Math.max(start,Math.min(end,value.length)):start;
 if(key==='clear')return {value:'',caret:0};
 if(key==='back'){if(start===end)start=Math.max(0,start-1);return {value:value.slice(0,start)+value.slice(end),caret:start};}
 const added=String(key).slice(0,Math.max(0,maxLength-(value.length-(end-start))));
 return {value:value.slice(0,start)+added+value.slice(end),caret:start+added.length};
}

function mkmMathApply(el,key){
 if(!el||el.disabled)return;
 const edited=mkmMathEditValue(el.value,el.selectionStart,el.selectionEnd,key,el.maxLength>0?el.maxLength:300);
 el.value=edited.value;try{el.setSelectionRange(edited.caret,edited.caret);}catch{}
 el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}));
}

function mkmMathSetMode(w,mode){
 const el=w.querySelector('[data-mkm-answer]');if(!el||el.disabled)return;
 w.dataset.mkmMode=mode;const math=mode==='math';
 el.readOnly=math&&w.dataset.mkmRequired!=='1';el.inputMode=math?'none':'text';
 w.querySelector('.mkm-math-panel').hidden=!math;
 w.querySelectorAll('[data-mkm-toggle]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mkmToggle===mode)));
 if(math){el.blur();}else{el.focus();try{el.setSelectionRange(el.value.length,el.value.length);}catch{}}
}

function mkmMathBind(){
 // One delegated binding survives live re-renders and supports all explicitly wrapped answer fields.
 document.addEventListener('pointerdown',e=>{
   const el=e.target.closest?.('[data-mkm-answer]');if(el&&el.closest('.mkm-math-field')?.dataset.mkmMode==='math'&&e.pointerType==='touch')e.preventDefault();
   const key=e.target.closest?.('[data-mkm-key]');if(key&&key.closest('.mkm-math-field')?.dataset.mkmMode==='math')e.preventDefault();
 });
 document.addEventListener('click',e=>{
   const tapped=e.target.closest?.('[data-mkm-answer]');const tappedBox=tapped?.closest('.mkm-math-field');if(tappedBox?.dataset.mkmMode==='math'){tappedBox.querySelector('.mkm-math-panel').hidden=false;return;}
   const b=e.target.closest?.('[data-mkm-key],[data-mkm-toggle]');const w=b?.closest('.mkm-math-field');if(!w)return;
   const el=w.querySelector('[data-mkm-answer]');if(!el||el.disabled)return;
   if(b.dataset.mkmToggle)mkmMathSetMode(w,b.dataset.mkmToggle);
   else mkmMathApply(el,b.dataset.mkmKey);
 });
 document.addEventListener('keydown',e=>{
   const el=e.target.closest?.('[data-mkm-answer]');if(!el||el.closest('.mkm-math-field')?.dataset.mkmMode!=='math'||e.ctrlKey||e.metaKey||e.altKey||e.isComposing)return;
   if(e.key==='Backspace'||e.key.length===1){e.preventDefault();mkmMathApply(el,e.key==='Backspace'?'back':e.key);}
 });
 document.addEventListener('paste',e=>{
   const el=e.target.closest?.('[data-mkm-answer]');if(!el||el.closest('.mkm-math-field')?.dataset.mkmMode!=='math')return;
   const value=e.clipboardData?.getData('text/plain');if(value!=null){e.preventDefault();mkmMathApply(el,value.replace(/[\r\n]+/g,' '));}
 });
}

const mkm221MotionMs=2300,mkm221ReactionMs=6000,mkm221LeadMs=180,mkm221BadgeMs=6200;

function mkm221Reduced(){return typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;}

function mkm221State(){return {positions:new Map(),round:'',reactions:new Map(),moves:new Map(),playedFinal:'',soundKey:'',bossKey:'',selfReaction:'',bossPublish:''};}

function mkm221Round(state,key){
 if(state.round!==key){state.round=key;state.reactions.clear();state.moves.clear();}
}

function mkm221Reaction(avatar,id,outcome,state,now=performance.now(),row=null,leader=false){
 if((!avatar&&!row)||!['correct','wrong','skip'].includes(outcome))return;
 let rec=state.reactions.get(id);
 if(!rec||rec.outcome!==outcome){rec={outcome,start:now+mkm221LeadMs};state.reactions.set(id,rec);}
 const elapsed=now-rec.start;
 if(elapsed>=mkm221ReactionMs||mkm221Reduced())return;
 const key=state.round+':'+id+':'+outcome+':'+rec.start+':'+(leader?'leader':'normal');
 const endIn=Math.max(0,mkm221ReactionMs-elapsed)+100;
 // Apply the card effect independently from the sprite, preserving rank FLIP transform.
 if(row&&row.dataset.mkm222Impact!==key){
   row.dataset.mkm222Impact=key;
   row.classList.remove('mkm222-leader-correct','mkm222-row-correct','mkm222-row-wrong');
   row.style.setProperty('--mkm221-delay',(-elapsed)+'ms');
   if(outcome==='correct')row.classList.add(leader?'mkm222-leader-correct':'mkm222-row-correct');
   else if(outcome==='wrong')row.classList.add('mkm222-row-wrong');
   setTimeout(()=>{if(row.dataset.mkm222Impact===key){
     row.classList.remove('mkm222-leader-correct','mkm222-row-correct','mkm222-row-wrong');
     row.style.removeProperty('--mkm221-delay');delete row.dataset.mkm222Impact;
   }},endIn);
 }
 if(!avatar||avatar.dataset.mkm221Reaction===key)return;
 avatar.dataset.mkm221Reaction=key;
 avatar.classList.remove('mkm22-reaction-correct','mkm22-reaction-wrong','mkm22-reaction-skip','mkm222-superjump');
 avatar.style.setProperty('--mkm221-delay',(-elapsed)+'ms');
 avatar.classList.add('mkm22-reaction-'+outcome);
 if(leader&&outcome==='correct')avatar.classList.add('mkm222-superjump');
 const cleanup=()=>{if(avatar.dataset.mkm221Reaction===key){
   avatar.classList.remove('mkm22-reaction-'+outcome,'mkm222-superjump');
   delete avatar.dataset.mkm221Reaction;avatar.style.removeProperty('--mkm221-delay');
 }};
 setTimeout(cleanup,endIn);
}

function mkm221AnimateRows(root,g,phase,state){
 if(!root||!['results','summary'].includes(phase))return;
 const rows=[...root.querySelectorAll('[data-mkm22-key]')];
 if(!rows.length)return; // question/waiting screen must not erase the previous leaderboard
 const key=phase+':'+mkm22ReviewIndex(g);
 mkm221Round(state,key);
 const now=performance.now(),old=state.positions,next=new Map();
 const parentTops=new Map();
 const boxes=new Map(rows.map(row=>{
   const parent=row.parentElement;
   if(parent&&!parentTops.has(parent))parentTops.set(parent,parent.getBoundingClientRect().top);
   return [row,{box:row.getBoundingClientRect(),parentTop:parentTops.get(parent)||0}];
 }));
 for(const row of rows){
   const id=row.dataset.mkm22Key,rank=Number(row.dataset.mkm22Rank),prev=old.get(id);
   const {box:b,parentTop}=boxes.get(row);
   const top=prev?.node===row?prev.top:b.top-parentTop;
   const height=b.height||64;
   next.set(id,{top,rank,node:row,height});
   if(prev&&rank>0&&prev.rank>0&&rank!==prev.rank){
     const direction=prev.rank-rank;
     const measured=prev.top-top;
     const delta=Math.abs(measured)>2?Math.max(-900,Math.min(900,measured)):Math.sign(direction)*Math.min(34,height*.45);
     state.moves.set(id,{start:now+mkm221LeadMs,delta,direction,rank});
   }
   const move=state.moves.get(id);
   if(move&&move.rank===rank){
     const elapsed=now-move.start;
     if(elapsed<mkm221MotionMs&&row.animate&&!mkm221Reduced()&&row.dataset.mkm221Move!==String(move.start)){
       row.dataset.mkm221Move=String(move.start);
       const anim=row.animate([{transform:'translateY('+move.delta+'px)',opacity:.84},{transform:'translateY(0)',opacity:1}],{duration:mkm221MotionMs,easing:'cubic-bezier(.25,.7,.24,1)',fill:'both',delay:mkm221LeadMs});
       anim.currentTime=Math.max(0,elapsed+mkm221LeadMs);
       // Avoid leaving a transform stacking context on completed rows.
       anim.onfinish=()=>{try{anim.cancel();}catch{}};
     }
     if(elapsed<mkm221BadgeMs&&!row.querySelector('.mkm22-rank-rise')){
       const badge=document.createElement('span');badge.className='mkm22-rank-rise '+(move.direction<0?'mkm221-rank-down':'');
       badge.textContent=(move.direction>0?'↑ ':'↓ ')+Math.abs(move.direction);
       row.append(badge);
       setTimeout(()=>badge.remove(),Math.max(0,mkm221BadgeMs-elapsed));
     }
   }
   if(mkm22CanFeedback(g)&&mkmAvatarsOn(g)&&row.dataset.mkm22Outcome){
     mkm221Reaction(row.querySelector('.rav'),id,row.dataset.mkm22Outcome,state,now,row,rank===1&&row===rows[0]);
   }
 }
 state.positions=next;
}

function mkm221Final(root,g,state){
 if(!root||g.status!=='podium'||['exam_strict','competition'].includes(g.gameVariant)||g.bossMode)return;
 if(!root.querySelector('.sr-podium')&& !root.querySelector('[data-mkm22-key]'))return;
 // Show a short lightweight celebration on the first final snapshot; never block buttons.
 if(mkm221Reduced()||root.querySelector('.mkm221-confetti'))return;
 const now=performance.now();if(!state.playedFinal)state.playedFinal={start:now};
 const elapsed=now-state.playedFinal.start;if(elapsed>=3400)return;
 const layer=document.createElement('div');layer.className='mkm221-confetti';layer.setAttribute('aria-hidden','true');
 layer.innerHTML=Array.from({length:24},(_,i)=>'<i style="--x:'+((i*37)%100)+'%;--d:'+((i%7)*.12-elapsed/1000)+'s;--spin:'+((i%2?1:-1)*360)+'deg;--color:'+['#ffe486','#75e9d1','#f6a5df','#b0c7ff'][i%4]+'"></i>').join('');
 root.append(layer);setTimeout(()=>layer.remove(),Math.max(0,3400-elapsed));
}

function mkm22Key(id){
 let h=2166136261;for(const c of String(id??'')){h^=c.codePointAt(0);h=Math.imul(h,16777619);}return (h>>>0).toString(36);
}

function mkm22Answer(p,i){return (p?.answers||[]).find(a=>a.questionIndex===i);}

function mkm22Streak(p,i){
 let n=0;for(let k=i;k>=0;k--){const a=mkm22Answer(p,k);if(!a?.isCorrect||a.usedBuyTime||(a.powerupUsed&&a.powerupUsed!=='wagerMultiplier'))break;n++;}return n;
}

function mkm22Outcome(p,i){
 const a=mkm22Answer(p,i);return !a||a.answer===null?'skip':a.isCorrect===true?'correct':a.isCorrect===false?'wrong':'skip';
}

function mkm22CanFeedback(g){
 return !['exam_strict','competition'].includes(g?.gameVariant)&&!( ['anonymous','anonymous_reveal_end'].includes(g?.gameVariant)&&g?.showAnswerInAnonymous===false);
}

function mkm22RankAttrs(p,id,rank,i,g){
 const on=mkm22CanFeedback(g)&&Number.isInteger(i)&&i>=0;
 return ' data-mkm22-key="'+mkm22Key(id)+'" data-mkm22-rank="'+Number(rank||0)+'"'+(on?' data-mkm22-outcome="'+mkm22Outcome(p,i)+'" data-mkm22-aura="'+Math.min(3,Math.floor(mkm22Streak(p,i)/3))+'"':'');
}

function mkm22ReviewIndex(g){
 return ['reveal_at_end','anonymous_reveal_end'].includes(g?.gameVariant)&&g.status==='results'?Number(g.reviewQuestionIndex??g.currentQuestionIndex):Number(g?.currentQuestionIndex??-1);
}

function mkm22AwardData(players,g,kind='sync'){
 const list=Array.isArray(players)?players:Object.values(players||{});
 const qn=g?.shuffledQuiz?.questions?.length||0, last=Math.min(qn-1,g?.currentQuestionIndex??qn-1);
 const stats=list.filter(p=>p?.status!=='inactive'&&p?.name).map(p=>{
   const correct=(p.answers||[]).filter(a=>a.isCorrect===true&&a.questionIndex>=0&&a.questionIndex<=last);
   let best=0;for(let i=0;i<=last;i++)best=Math.max(best,mkm22Streak(p,i));
   const validTimes=correct.map(a=>a.timeMs).filter(n=>typeof n==='number'&&Number.isFinite(n)&&n>=0);
   let comeback=0;for(let i=1;i<=last;i++){const a=mkm22Answer(p,i-1);if(a&&a.isCorrect===false&&mkm22Answer(p,i)?.isCorrect===true)comeback++;}
   return {p,correct:new Set(correct.map(a=>a.questionIndex)).size,best,fast:validTimes.length?Math.min(...validTimes):Infinity,comeback};
 });
 const out=[];
 const award=(icon,title,detail,eligible,value,reverse=false)=>{
   const candidates=stats.filter(eligible);if(!candidates.length)return;
   const best=(reverse?Math.min:Math.max)(...candidates.map(value));if(!Number.isFinite(best))return;
   out.push({icon,title,detail:detail(best),players:candidates.filter(x=>value(x)===best).map(x=>x.p)});
 };
 if(kind==='race')award('🎓','นักตอบแม่น',v=>v+' ข้อที่ตอบถูก',x=>x.correct>0,x=>x.correct);
 else award('🎓','เทพวิชาการ',v=>v+' คะแนนหลัก',x=>Number(x.p.realScore??x.p.score??x.correct)>0,x=>Number(x.p.realScore??x.p.score??x.correct));
 award('🔥','ไร้หยุดยั้ง',v=>'ตอบถูกต่อเนื่อง '+v+' ข้อ',x=>x.best>=2,x=>x.best);
 if(kind==='race')award('⚡','สายฟ้าแลบ',v=>(v/1000).toFixed(2)+' วินาที (ข้อที่ตอบถูก)',x=>Number.isFinite(x.fast),x=>x.fast,true);
 award('🎯','แม่นเหมือนจับวาง',v=>'ตอบถูกครบ '+v+' ข้อ',x=>qn>0&&last===qn-1&&x.correct===qn,x=>x.correct);
 award('🛡️','นักสู้ไม่ยอมแพ้',v=>'กลับมาตอบถูก '+v+' ครั้ง',x=>x.comeback>0,x=>x.comeback);
 return out;
}

function mkm22AwardsHTML(players,g,kind='sync',selfNames=null){
 const awards=mkm22AwardData(players,g,kind).map(a=>({...a,players:selfNames?a.players.filter(p=>selfNames.includes(p.name)):a.players})).filter(a=>a.players.length);
 if(!awards.length)return '';
 return '<section class="mkm22-awards"><h3>✨ '+(selfNames?'ฉายาที่คุณได้รับ':'ฉายาพิเศษ')+'</h3><div class="mkm22-award-grid">'+awards.map(a=>'<article class="mkm22-award"><span class="mkm22-award-icon">'+a.icon+'</span><div><strong>'+a.title+'</strong><small>'+a.detail+'</small></div><div class="mkm22-award-names">'+a.players.map(p=>'<span>'+ (kind==='race'?mkmRaceName(g,p.name):mkmNameHTML(p.name))+'</span>').join('')+'</div></article>').join('')+'</div></section>';
}

function mkm22BossTarget(g){const n=Number(g?.bossTargetPercent);return [60,70,80,90,100].includes(n)?n:80;}

function mkm22BossRoster(g){
 if(Array.isArray(g?.bossRoster)&&g.bossRoster.length)return [...new Set(g.bossRoster)];
 if(g?.cardActive?.length)return [...new Set(g.cardActive.map(r=>r.name))];
 return Object.values(g?.players||{}).filter(p=>p?.status!=='inactive'&&p?.name).map(p=>p.name);
}

function mkm22BossStats(g,role='admin'){
 const qn=g?.shuffledQuiz?.questions?.length||0,roster=mkm22BossRoster(g);
 const i=Number(g?.currentQuestionIndex??-1);
 // Only use revealed rounds; while answering, never leak current-question correctness.
 const limit=Math.min(qn-1,['results','podium'].includes(g?.status)?i:i-1);
 const snapshot=g?.bossRoundStats;
 if(role==='student'&&snapshot?.index===limit&&snapshot?.stats?.hasTeam&&(g.status!=='podium'||snapshot.phase==='podium'))return snapshot.stats;
 const source=Object.values(g?.publicLeaderboard||[]);
 const map=new Map(source.map(p=>[p.name,p]));
 let hits=0,roundHits=0,roundAnswered=0;
 for(const name of roster){
   const p=map.get(name),seen=new Set();
   for(const a of (p?.answers||[])){const k=a.questionIndex;if(!Number.isInteger(k)||k<0||k>limit||seen.has(k))continue;seen.add(k);if(a.isCorrect===true)hits++;if(k===i&&['results','podium'].includes(g.status)){if(a.answer!==null)roundAnswered++;if(a.isCorrect===true)roundHits++;}}
 }
 const max=roster.length*qn,target=Math.max(1,Math.ceil(max*mkm22BossTarget(g)/100)),hasTeam=max>0;
 return {qn,players:roster.length,targetPercent:mkm22BossTarget(g),target,hits,remaining:Math.max(0,target-hits),percent:hasTeam?Math.min(100,Math.round(100*hits/target)):0,won:hasTeam&&hits>=target,hasTeam,roundHits,roundAnswered,limit};
}

function mkm22BossHTML(g,role){
 const st=mkm22BossStats(g,role),lobby=g.status==='lobby',final=g.status==='podium',result=g.status==='results';
 if(role==='student'&&(result||final)&&!(g.bossRoundStats?.index===st.limit&&g.bossRoundStats?.phase===g.status&&g.bossRoundStats?.stats?.hasTeam))return '<section class="mkm22-boss"><h2>🐉 กำลังซิงก์ผลภารกิจ...</h2><p>รอข้อมูลคะแนนรวมจากเครื่องครู</p></section>';
 const title=final?(st.won?'🏆 พิชิตบอสสำเร็จ!':'🌟 ภารกิจสิ้นสุด — ลุยใหม่ได้!'):st.won?'🎉 บอสพ่ายแล้ว! เก็บคำตอบให้ครบ':'🐉 Boss Battle • รวมพลังทั้งห้อง';
 const hitClass=(result&&st.roundHits>0?'mkm22-boss-hit':'')+(st.won?' mkm22-boss-won':'');
 return '<section class="mkm22-boss '+hitClass+'"><div class="mkm22-boss-top"><div class="mkm22-boss-mascot">'+srAvatarHTML({kind:'dragon',color:2,extra:'star',face:'smile',bg:2},'mkm22-boss','large')+'</div><div class="mkm22-boss-content"><h2>'+title+'</h2><p>'+(lobby?'ตอบถูก 1 ข้อ = โจมตี 1 พลัง • เป้าหมาย '+st.targetPercent+'% ของคำตอบทั้งหมด':'พลังชีวิตบอส '+st.remaining.toLocaleString()+' / '+st.target.toLocaleString())+'</p>'+(!lobby?'<div class="mkm22-hp" role="progressbar" aria-label="พลังชีวิตบอส" aria-valuenow="'+(100-st.percent)+'" aria-valuemin="0" aria-valuemax="100"><div style="width:'+(100-st.percent)+'%"></div></div><div class="mkm22-boss-meta"><b>โจมตีสะสม '+st.hits.toLocaleString()+' ครั้ง</b><span>เป้าหมาย '+st.targetPercent+'% • '+st.players+' คน</span></div>':'')+'</div></div>'+(result?'<div class="mkm22-boss-round"><strong>⚔️ รอบนี้โจมตี '+st.roundHits+' ครั้ง</strong><span>ตอบแล้ว '+st.roundAnswered+' / '+st.players+' คน</span></div>':'')+(final?'<p class="mkm22-boss-final">ทุกคำตอบที่ถูกต้องมีส่วนช่วยให้ห้องเข้าใกล้เป้าหมาย ขอบคุณที่ร่วมมือกัน!</p>':'')+'</section>';
}

let mkm221SoundFallback=true,mkm22Audio=null,mkm221AudioToken=0;

function mkm22SoundOn(){try{return localStorage.getItem('mkm22-sound')!=='off';}catch{return mkm221SoundFallback;}}

function mkm221SetSound(on){mkm221SoundFallback=!!on;try{localStorage.setItem('mkm22-sound',on?'on':'off');}catch{}if(!on)mkm221AudioToken++;}

async function mkm22Unlock(){
 if(!mkm22SoundOn())return false;
 try{
   const C=window.AudioContext||window.webkitAudioContext;if(!C)return false;
   if(!mkm22Audio||mkm22Audio.state==='closed')mkm22Audio=new C();
   if(mkm22Audio.state!=='running')await mkm22Audio.resume();
   return mkm22Audio.state==='running';
 }catch{return false;}
}

function mkm221PlayNotes(kind){
 if(!mkm22SoundOn()||!mkm22Audio||mkm22Audio.state!=='running')return false;
 const notes={start:[440,554,659],correct:[523,659,784,1047],wrong:[392,330],skip:[392],round:[440,587,659,784],win:[523,659,784,1047,1319],end:[523,440,392],boss:[330,440,660]}[kind]||[];
 try{const t=mkm22Audio.currentTime;notes.forEach((f,i)=>{const o=mkm22Audio.createOscillator(),gain=mkm22Audio.createGain(),at=t+i*.115;o.type='sine';o.frequency.value=f;gain.gain.setValueAtTime(.001,at);gain.gain.exponentialRampToValueAtTime(.13,at+.023);gain.gain.exponentialRampToValueAtTime(.001,at+.22);o.connect(gain);gain.connect(mkm22Audio.destination);o.start(at);o.stop(at+.24);});return true;}catch{return false;}
}

function mkm22Play(kind){
 if(!mkm22SoundOn()||!mkm22Audio)return false;
 const token=++mkm221AudioToken;
 if(mkm22Audio.state==='running')return mkm221PlayNotes(kind);
 // The native browser may still be resuming the AudioContext after a user gesture.
 // Never replay an old round once a newer one has arrived.
 mkm22Unlock().then(ok=>{if(ok&&token===mkm221AudioToken)mkm221PlayNotes(kind);});
 return true;
}

function mkm22SoundMount(root,role){
 if(!root)return;
 let bar=root.querySelector('.mkm22-sound');
 if(!bar){
   bar=document.createElement('div');bar.className='mkm22-sound';
   const button=document.createElement('button');button.type='button';button.className='mkm221-toggle-sound';
   button.onclick=async()=>{const on=!mkm22SoundOn();mkm221SetSound(on);draw(button);if(on&&await mkm22Unlock())mkm22Play('correct');};
   bar.append(button);
   root.prepend(bar);
 }
 function draw(button){const on=mkm22SoundOn();button.textContent=on?'🔊 เสียง เปิด':'🔇 เสียง ปิด';button.setAttribute('aria-pressed',String(on));}
 const toggle=bar.querySelector('.mkm221-toggle-sound');if(toggle)draw(toggle);
}

const mkm22Visual={room:'',role:'',...mkm221State()};

function mkm22Prepare(room,role){
 if(mkm22Visual.room!==room||mkm22Visual.role!==role)Object.assign(mkm22Visual,mkm221State(),{room,role});
}

function mkm22DecorateRanks(root,g,role,room,phase='results'){
 mkm22Prepare(room,role);
 mkm221AnimateRows(root,g,phase,mkm22Visual);
}

function mkm22PlayPhase(g,role,room,kind,player=null){
 mkm22Prepare(room,role);
 const status=g.status,i=mkm22ReviewIndex(g);
 if(!['question','results','summary','podium'].includes(status))return;
 if(status==='summary'&&kind==='sync')return;
 if(['exam_strict','competition'].includes(g.gameVariant))return;
 if(g.bossMode&&role==='student'&&status==='podium'&&g.bossRoundStats?.phase!=='podium')return;
 const key=status+':'+i;if(mkm22Visual.soundKey===key)return;mkm22Visual.soundKey=key;
 if(status==='question')mkm22Play('start');
 else if(status==='podium')mkm22Play(g.bossMode?(mkm22BossStats(g,role).won?'win':'end'):'win');
 else if(!mkm22CanFeedback(g))return;
 else if(g.bossMode)mkm22Play(mkm22BossStats(g,role).roundHits?'boss':'round');
 else if(role==='student'&&player)mkm22Play(mkm22Outcome(player,i));
 else mkm22Play('round');
}

function mkm22MountAwards(root,g,kind,role,players,selfNames=null){
 if(!root||root.querySelector('.mkm22-awards')||g.bossMode||g.status!=='podium'||['exam_strict','competition'].includes(g.gameVariant))return;
 const markup=mkm22AwardsHTML(players,g,kind,selfNames);if(!markup)return;
 const button=root.querySelector('#close-game-final-btn,#sr-card-back,#sr-back,#student-exit-game-btn');
 const target=button?.closest('.sr-actions')||button?.parentElement;
 if(target&&target!==root)target.insertAdjacentHTML('beforebegin',markup);else root.insertAdjacentHTML('beforeend',markup);
}

function mkm22BossDecorate(root,g,role){
 if(!root||!g.bossMode)return;
 root.classList.add('mkm22-boss-root');
 const status=g.status,visible=['lobby','question','summary','results','podium'].includes(status);
 if(!visible)return;
 if(status==='lobby'&&role==='admin'){const c=root.querySelector('#confidence-scoring-toggle');if(c){c.checked=false;c.disabled=true;const container=c.closest('label')?.parentElement;if(container)container.hidden=true;}}
 if(role==='student'&&['results','podium'].includes(status)){
   const exit=root.querySelector('#student-exit-game-btn'),hostText=status==='podium'?'จบภารกิจแล้ว':'รอครูเริ่มข้อถัดไป';
   root.innerHTML='<div class="mkm22-boss-student">'+mkm22BossHTML(g,role)+'<p class="text-center mt-4 font-bold">'+hostText+'</p></div>';
   const my=localTeamPlayers.map(name=>g.players?.[name]).filter(Boolean);
   if(my.length){root.querySelector('.mkm22-boss-student').insertAdjacentHTML('beforeend','<div class="mkm22-boss-self">'+my.map(p=>'<div>'+syncAvatarHTML(g,p.name,p,'med',true)+'<b>'+mkmNameHTML(p.name)+'</b><span>'+ (status==='podium'?'ตอบถูก '+(p.answers||[]).filter(a=>a.isCorrect===true).length+' ข้อ':mkm22Outcome(p,g.currentQuestionIndex)==='correct'?'โจมตีสำเร็จ!':mkm22Outcome(p,g.currentQuestionIndex)==='wrong'?'ครั้งต่อไปสู้ใหม่!':'ยังไม่ได้ตอบ')+'</span></div>').join('')+'</div>');}
   if(status==='results'&&mkmAvatarsOn(g)){
       mkm221Round(mkm22Visual,'boss:'+g.currentQuestionIndex);
       root.querySelectorAll('.mkm22-boss-self .rav').forEach((a,i)=>{
          const p=my[i];if(p)mkm221Reaction(a,mkm22Key(p.name),mkm22Outcome(p,g.currentQuestionIndex),mkm22Visual);
       });
   }
   if(status==='podium'){if(exit)root.append(exit);else{const b=document.createElement('button');b.id='student-exit-game-btn';b.type='button';b.className='sr-btn sr-btn-primary mt-4';b.textContent='จบเกมและกลับหน้าหลัก';b.onclick=()=>window.location.reload();root.append(b);}}
 }else{
   let panel=root.querySelector('.mkm22-boss');
   const markup=mkm22BossHTML(g,role);
   if(!panel)root.insertAdjacentHTML('afterbegin',markup);
   else if(panel.dataset.signature!==markup){panel.outerHTML=markup;}
   panel=root.querySelector('.mkm22-boss');if(panel)panel.dataset.signature=markup;
   if(status==='results'){const score=root.querySelector('.sync20-score-column');if(score)score.hidden=true;}
   if(status==='podium'){const h=root.querySelector('.sr-headline');if(h)h.textContent='ผลภารกิจร่วมมือ';}
 }
}

let mkm27GameObserver=null;

const mkm27ObservedAvatars=new Set();

function mkm27ObserveGameAvatars(root){
 if(!root||typeof IntersectionObserver!=='function')return;
 if(!mkm27GameObserver){const watcher=new IntersectionObserver(entries=>{
   if(mkm27GameObserver!==watcher)return;
   for(const entry of entries){
     const node=entry.target;
     if(!node.isConnected){mkm27GameObserver.unobserve(node);mkm27ObservedAvatars.delete(node);continue;}
     node.classList.toggle('mkm27-avatar-away',!entry.isIntersecting);
   }
 },{root:null,rootMargin:'160px 0px',threshold:0});mkm27GameObserver=watcher;}
 const current=new Set(root.querySelectorAll('.rav'));
 for(const node of mkm27ObservedAvatars)if(!current.has(node)){mkm27GameObserver.unobserve(node);node.classList.remove('mkm27-avatar-away');mkm27ObservedAvatars.delete(node);}
 for(const node of current)if(!mkm27ObservedAvatars.has(node)){mkm27ObservedAvatars.add(node);mkm27GameObserver.observe(node);}
}

function mkm27StopGameObserver(){
 if(mkm27GameObserver)mkm27GameObserver.disconnect();
 for(const node of mkm27ObservedAvatars)node.classList.remove('mkm27-avatar-away');
 mkm27ObservedAvatars.clear();mkm27GameObserver=null;
}

function mkm22AfterSync(g){
 const role='student',room='sync:'+currentLiveGameId;
 const root=liveGameView.querySelector('.sync19-game,.sr-game');
 if(!root)return;
 mkm27ObserveGameAvatars(root);
 const kind=g.speedRace?'race':'sync';
 mkm22Prepare(room,role);
 if(g.bossMode){;mkm22BossDecorate(root,g,role);}
 mkm22SoundMount(root,role);
 const phase=g.status;
 if(!g.bossMode&&['results','summary'].includes(phase))mkm22DecorateRanks(root,g,role,room,phase);
 mkm221Final(root,g,mkm22Visual);
 if(phase==='podium'&&!g.bossMode){
   const players=g.publicLeaderboard?.length?g.publicLeaderboard:g.players;
   mkm22MountAwards(root,g,kind,role,players,localTeamPlayers);
 }
 const p=role==='student'&&localTeamPlayers.length===1?g.players?.[localTeamPlayers[0]]:null;
 mkm22PlayPhase(g,role,room,kind,p);
}

function mkm22AfterRace(s){
 const g=s.g,role=s.role,room='race:'+s.id,root=liveGameView.querySelector('.sr-game');if(!g||!root)return;
 mkm27ObserveGameAvatars(root);
 mkm22Prepare(room,role);
 mkm22SoundMount(root,role);
 if(['summary','podium'].includes(g.status)){
   mkm22DecorateRanks(root,g,role,room,g.status);
   const p=g.players?.[s.playerId],own=root.querySelector('.sr-result');
   if(role==='student'&&p&&own&&g.status==='summary'){
     const key=String(g.currentQuestionIndex);
     own.dataset.mkm22Aura=String(Math.min(3,Math.floor(mkm22Streak(p,g.currentQuestionIndex)/3)));
     mkm221Round(mkm22Visual,'summary:'+key);if(mkmAvatarsOn(g))mkm221Reaction(own.querySelector('.rav'),'self:'+s.playerId,mkm22Outcome(p,g.currentQuestionIndex),mkm22Visual,performance.now(),own,false);
   }
   if(g.status==='podium')mkm22MountAwards(root,g,'race',role,g.players,[p?.name]);
 }
 mkm221Final(root,g,mkm22Visual);
 mkm22PlayPhase(g,role,room,'race',g.players?.[s.playerId]);
}

function mkm22BossSettings(){
 const boss=document.querySelector('input[name="syncVariant"]:checked')?.value==='boss_battle';
 const panel=document.getElementById('mkm22-boss-settings');if(panel)panel.hidden=!boss;
 const market=document.getElementById('enable-black-market-checkbox'),card=['card','card_live'].includes(document.querySelector('input[name="syncInputMode"]:checked')?.value);if(market)market.disabled=boss||card;
}

function mkm22Bind(){
 document.addEventListener('pointerdown',mkm22Unlock,{capture:true,passive:true});
 document.addEventListener('keydown',mkm22Unlock,{capture:true,passive:true});
 document.addEventListener('change',e=>{if(e.target.matches?.('input[name="syncVariant"],input[name="syncInputMode"]'))mkm22BossSettings();});
}

function srPinPad(kind){if(kind==='live')void mkm28LoadGameModes().catch(()=>{});
    const kahoot=kind==='kahoot',length=kahoot?7:4;let digits='',busy=false;
    const root=srPanel('ป้อนรหัสเข้าร่วม','<div id="sr-digits" class="sr-pin-digits '+(kahoot?'seven':'')+'" aria-live="polite"></div><div class="sr-keyboard">'+[1,2,3,4,5,6,7,8,9,'',0,'⌫'].map(n=>n===''?'<div></div>':'<button type="button" class="sr-key" data-key="'+n+'" aria-label="'+(n==='⌫'?'ลบตัวเลข':n)+'">'+n+'</button>').join('')+'</div>'+(kahoot?'<button type="button" id="sr-go" class="w-full sr-primary mt-4" disabled>เข้าร่วม Kahoot</button>':'')+'<p id="sr-pin-msg" class="sr-pin-msg" role="status" aria-live="polite"></p>'+(kahoot?'<button type="button" id="sr-other" class="mt-3 text-indigo-700 underline text-sm w-full">ใช้รหัสความยาวอื่น / ลิงก์ Kahoot</button>':''),{pin:true,subtitle:'กรอกรหัส '+length+' หลักจากหน้าจอครู'});
    const $=id=>root.querySelector('#'+id),keys=[...root.querySelectorAll('.sr-key')];
    const msg=(message,error=false)=>{const p=$('sr-pin-msg');p.textContent=message;p.classList.toggle('text-red-600',error);p.classList.toggle('text-indigo-600',!error);};
    const draw=()=>{$('sr-digits').innerHTML=Array.from({length},(_,i)=>'<div class="sr-digit '+(i<digits.length?'filled':i===digits.length?'active':'')+'">'+(digits[i]||'')+'</div>').join('');keys.forEach(b=>b.disabled=busy);if(kahoot)$('sr-go').disabled=busy||digits.length!==length;};
    const submitLive=async()=>{if(kahoot||busy||digits.length!==length||!root.isConnected)return;
        busy=true;draw();msg('กำลังค้นหาห้อง...');
        try{await srFindRoom(digits,root);}catch(e){if(root.isConnected){digits='';msg(e.message,true);}}
        finally{busy=false;if(root.isConnected)draw();}
    };
    const key=k=>{if(busy)return;msg('');if(k==='⌫'||k==='Backspace')digits=digits.slice(0,-1);else if(/^\d$/.test(k)&&digits.length<length)digits+=k;draw();if(!kahoot&&digits.length===length)void submitLive();};
    keys.forEach(b=>b.onclick=()=>key(b.dataset.key));
    root.tabIndex=-1;root.focus();root.onkeydown=e=>{if(/^\d$/.test(e.key)||e.key==='Backspace'){e.preventDefault();key(e.key);}else if(e.key==='Escape')root.remove();else if(kahoot&&e.key==='Enter'&&!$('sr-go').disabled){e.preventDefault();$('sr-go').click();}};
    root.onpaste=e=>{const p=e.clipboardData?.getData('text').trim();if(!busy&&p?.length===length&&/^\d+$/.test(p)){e.preventDefault();digits=p;msg('');draw();if(!kahoot)void submitLive();}};
    if(kahoot){$('sr-go').onclick=()=>{if(digits.length!==length)return;kcOpenJoin(kcJoinTarget(digits).url);msg('เปิดหน้า Kahoot ทางการแล้ว');};$('sr-other').onclick=()=>{root.remove();kcOpenModal('student');};}draw();
}

async function srAwaitUid(){
    if(srUid())return srUid();
    return new Promise((resolve,reject)=>{
        let unsub=null,settled=false;const finish=(err,user)=>{if(settled)return;settled=true;clearTimeout(timer);unsub?.();err?reject(err):resolve(user.uid);};
        const timer=setTimeout(()=>finish(Error('ยังเชื่อมต่อบัญชีไม่ได้ กรุณาลองอีกครั้ง')),15000);
        unsub=onAuthStateChanged(auth,user=>{if(user)finish(null,user);},e=>finish(e));
        if(settled)unsub?.();
    });
}

// V29.1: prioritize an ongoing room over a finished room with a recycled PIN.
function mkm291FindRaceRoom(docs,uid){
 const rooms=docs.filter(d=>d.data()?.raceVersion===16);
 const ongoing=rooms.filter(d=>['lobby','question','summary'].includes(d.data().status));
 const recent=(a,b)=>(srTs(b.data().createdAt)||0)-(srTs(a.data().createdAt)||0);
 return ongoing.filter(d=>d.data().players?.[uid]?.status==='active').sort(recent)[0]||ongoing.sort(recent)[0]||rooms.filter(d=>d.data().status==='podium'&&d.data().players?.[uid]?.status==='active').sort(recent)[0]||null;
}
// DOM-only, idempotent; does not change room membership or create listeners.
function mkm291RaceControls(s,g){
 const root=liveGameView.querySelector('.sr-game'),header=root?.querySelector('.sr-top');
 if(!header||!['lobby','question','summary'].includes(g.status))return;
 if(s.role==='admin'){
  if(!header.querySelector('[data-mkm291-pin]')){
   const pin=document.createElement('span');pin.className='sr-pill';pin.dataset.mkm291Pin='1';
   pin.style.cssText='font-size:1.05rem;font-weight:900;letter-spacing:.05em;white-space:nowrap;background:#ffdc7870;color:#fff;border-color:#ffe49a';
   pin.setAttribute('aria-label','รหัสเข้าร่วมเกมสด');pin.textContent='PIN: '+String(g.gamePin||'—');header.append(pin);
  }
 }else if(g.status!=='lobby'&&!header.querySelector('[data-mkm291-exit]')){
  const b=document.createElement('button');b.type='button';b.className='sr-pill';b.dataset.mkm291Exit='1';b.style.cssText='cursor:pointer;min-height:40px;white-space:normal;';
  b.textContent='ออกชั่วคราว';b.title='กลับเข้าด้วย PIN เดิม คะแนนและตัวละครยังอยู่';b.onclick=()=>{if(srState===s)srLeave('student');};header.append(b);
 }
}
async function srFindRoom(pin,root){
    if(!/^\d{4}$/.test(pin))throw Error('กรุณากรอกรหัส 4 หลัก');
    const uid=await srAwaitUid();
    const snaps=await getDocsFromServer(query(collection(db,'artifacts/'+appId+'/public/data/liveGames'),where('gamePin','==',pin)));
    if(!root.isConnected)return;
    const found=mkm291FindRaceRoom(snaps.docs,uid);
    if(!found)throw Error('ไม่พบห้องเกมสด หรือเกมสิ้นสุดแล้ว');
    const g=found.data();
    if(g.players?.[uid]?.status==='active'){root.remove();await srWatch(found.id,'student',{playerId:uid,initialGame:g});return;}
    if(g.status!=='lobby')throw Error('เกมเริ่มแล้ว • กลับเข้าได้ด้วยบัญชีเดิมที่เคยเข้าร่วมเท่านั้น');
    root.remove();await srJoinForm(found.id,g);
}

async function srJoinForm(id,g){
    window.MKMTheme?.applyRoom(g);
    const roster=g.raceJoinMode==='roster',uid=srUid()||id;
    const field=roster?'<select id="sr-name"><option value="">— เลือกชื่อ —</option>'+g.raceRoster.map((n,i)=>'<option value="'+i+'">'+srE(mkmRosterLabel(n,g.raceRoster))+'</option>').join('')+'</select>':'<input id="sr-name" maxlength="40" placeholder="ชื่อเล่น" autocomplete="off">';
    const root=srPanel('เข้าร่วมเกมสด','<div class="sr-join-topic">'+srE(g.shuffledQuiz.topic||'เกมสด')+' • ห้อง '+srE(g.gamePin)+'</div><label for="sr-name" class="sr-join-label">'+(roster?'เลือกชื่อของคุณ':'ตั้งชื่อเล่น')+'</label>'+field+(mkmAvatarsOn(g)?srAvatarMakerHTML():'')+'<div class="sr-join-actions"><button id="sr-enter" type="button" class="sr-primary">เข้าร่วมเกมสด</button><p id="sr-join-msg" class="text-red-600 text-sm mt-2" role="status"></p></div>',{join:true});
    const $=id=>root.querySelector('#'+id),maker=mkmAvatarsOn(g)?srAvatarMaker(root,srAvatarLoad(uid),uid):null;
    if($('sr-x'))$('sr-x').onclick=()=>{root.remove();window.MKMTheme?.clearRoom();};
    $('sr-enter').onclick=async()=>{const raw=$('sr-name').value,name=roster?(raw===''?'':g.raceRoster[Number(raw)]):raw.trim();if(!name){$('sr-join-msg').textContent='กรุณาระบุชื่อ';$('sr-name').focus();return;}
        $('sr-enter').disabled=true;try{const avatar=maker?.getValue()??null,membership=await srJoin(id,name,avatar);if(avatar)srAvatarSave(avatar);root.remove();await srWatch(id,'student',membership);}catch(e){$('sr-join-msg').textContent=e.message;$('sr-enter').disabled=false;}};
    $('sr-name').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();$('sr-enter').click();}};
}

async function srJoin(id,name,avatar=null){
    const uid=await srAwaitUid();
    const ref=doc(db,srPath(id));
    return runTransaction(db,async tx=>{
        const snap=await tx.get(ref),g=snap.data();if(!g||g.raceVersion!==16)throw Error('ไม่พบห้องเกม');
        let players=g.players||{};
        if(players[uid]?.status==='active')return {playerId:uid,initialGame:g};
        if(g.status!=='lobby')throw Error('เกมเริ่มแล้ว ไม่สามารถเพิ่มผู้เล่นใหม่');
        if(typeof name!=='string'||!name.trim()||name.length>(g.raceJoinMode==='roster'?200:40))throw Error('ชื่อไม่ถูกต้อง');
        if(g.raceJoinMode==='roster'&&!g.raceRoster.includes(name))throw Error('กรุณาเลือกชื่อจากรายชื่อ');
        if(Object.values(players).some(p=>p.status==='active'&&p.name.trim().toLowerCase()===name.trim().toLowerCase()))throw Error('ชื่อนี้มีผู้เล่นแล้ว');
        if(Object.keys(players).length>=100&&!players[uid])throw Error('ห้องเต็ม (100 คน)');
        const committedPlayers={...players,[uid]:{name:name.trim(),status:'active',score:0,answers:[],pending:null,correctStreak:0,avatar:srAvatarNormalize(avatar,uid)}};
        tx.update(ref,{players:committedPlayers});
        return {playerId:uid,initialGame:{...g,players:committedPlayers}};
    });
}

function srClear(){if(!srState)return;clearInterval(srState.clock);clearTimeout(srState.verifyTimer);srState.unsub?.();if(unsubscribeLiveGameListener===srState.unsub)unsubscribeLiveGameListener=null;srState=null;}

function srLeave(role){mkm29Module?.closeDialog();srClear();sessionStorage.removeItem('activeGameSession');showView('student');}

async function srResume(state){
    const uid=await srAwaitUid();
    if(state.playerId&&state.role==='student'&&state.playerId!==uid){sessionStorage.removeItem('activeGameSession');showMessage('บัญชีผู้เล่นเปลี่ยนไป กรุณาเข้าร่วมห้องด้วยบัญชีเดิม');return;}
    // The listener reads the current server state; don't discard a valid session because of stale local data.
    await srWatch(state.gameId,state.role,{playerId:state.playerId||uid});
}

function srApplyGame(s,g){
    if(srState!==s)return;
    const mkm27Start=window.MKMPerf?.start();
    s.g=g;window.MKMTheme?.applyLiveRoom(g);currentQuizData=g.shuffledQuiz;currentLiveGamePin=g.gamePin;srRender(s);mkm291RaceControls(s,g);try{mkm22AfterRace(s);}catch(e){console.warn("Game visual effects",e);}mkm29Render(g,true,s.role,s.playerId?[s.playerId]:[],s.id);
    window.MKMPerf?.end('Live',mkm27Start);
}

function srHasMembership(...args){return mkm28GameModule.srHasMembership(...args);}

function srSyncNotice(...args){return mkm28GameModule.srSyncNotice(...args);}

function srVerifyMissing(...args){return mkm28GameModule.srVerifyMissing(...args);}

async function srWatch(id,role,membership={}){
    try{await mkm28LoadGameModes();}catch(e){showMessage("โหลดระบบเกมสดไม่สำเร็จ กรุณาเข้าร่วมใหม่");return;}
    srClear();if(unsubscribeLiveGameListener)unsubscribeLiveGameListener();if(unsubscribePlayersCollectionListener)unsubscribePlayersCollectionListener();if(unsubscribePlayerDocListener)unsubscribePlayerDocListener();
    currentLiveGameId=id;(currentMode='student');role='student';showView('live-game');
    liveGameView.innerHTML='<p id="sr-connecting" class="p-8 text-center">กำลังเชื่อมต่อเกมสด...</p>';
    const s={id,role,playerId:membership.playerId||srUid(),hostUid:srUid(),g:null,key:'',busy:false,closing:false,clock:null,unsub:null,notice:'',missingChecks:0,seq:0,verifying:false,verifyTimer:null};srState=s;
    sessionStorage.setItem('activeGameSession',JSON.stringify({gameId:id,mode:'speedRace',role,...(s.playerId?{playerId:s.playerId}:{})}));
    // Use the exact result of the successful registration. The first local snapshot can predate that commit.
    if(srHasMembership(s,membership.initialGame))srApplyGame(s,membership.initialGame);
    s.unsub=onSnapshot(doc(db,srPath(id)),{includeMetadataChanges:true},snap=>{
        if(srState!==s)return;
        // Never use cached or uncommitted snapshots to remove players or roll back their screen.
        if(snap.metadata?.fromCache||snap.metadata?.hasPendingWrites){if(!s.g)srSyncNotice(s,'กำลังรอข้อมูลจากเซิร์ฟเวอร์...');return;}
        const seq=++s.seq,g=snap.exists()?snap.data():null;
        if(!srHasMembership(s,g)){void srVerifyMissing(s,seq);return;}
        s.missingChecks=0;clearTimeout(s.verifyTimer);srApplyGame(s,g);srSyncNotice(s,'');
    },e=>{if(srState!==s)return;liveGameView.innerHTML='<div class="p-6 text-red-700">เชื่อมต่อห้องไม่สำเร็จ: '+srE(e.message)+'<div class="flex gap-3 mt-4"><button id="sr-retry" class="bg-indigo-600 text-white rounded-lg p-3">เชื่อมต่ออีกครั้ง</button><button id="sr-back" class="underline">กลับ</button></div></div>';document.getElementById('sr-back').onclick=()=>srLeave(role);document.getElementById('sr-retry').onclick=()=>srWatch(id,role,{playerId:s.playerId,initialGame:s.g});});
    unsubscribeLiveGameListener=s.unsub;s.clock=setInterval(()=>srTick(s),200);
}

function srAnswerText(g,q){
    const type=cardQuestionType(g);
    if(type==='complex')return q.onetComplex.statements.map(st=>st.answer?'ใช่':'ไม่ใช่').join(' / ');
    if(type==='short_answer'||type==='fill_in_no_choices')return q.idealAnswer??'';
    if(type==='true_false')return (q.correctAnswer===true||String(q.correctAnswer).toLowerCase()==='true')?'ใช่ / ถูก':'ไม่ใช่ / ผิด';
    if(type==='matching_item')return q.correctResponse??'';
    return q.options?.[Number(q.correctAnswerIndex)]??'';
}

function srLeaderboard(players,limit=Infinity,g={}){
    const ranked=srRank(players).slice(0,limit);let rank=0,prev=null;
    return '<div class="sr-ranked">'+ranked.map(([id,p],i)=>{if(p.score!==prev)rank=i+1;prev=p.score;return '<div class="sr-rank-row"'+mkm22RankAttrs(p,id,rank,mkm22ReviewIndex(g),g)+'><b class="sr-rank-num">'+rank+'</b>'+mkmRaceAvatar(g,p.avatar,id,'small')+'<b class="sr-rank-name">'+mkmRaceName(g,p.name)+'</b><span class="sr-rank-score">'+Number(p.score||0).toLocaleString('th-TH')+'</span></div>';}).join('')+'</div>';
}

function srPodium(players,g={}){
    const ranking=srRank(players),top=ranking.slice(0,3);
    const order=top.length===3?[top[1],top[0],top[2]]:top;
    return '<div class="sr-podium">'+order.map(([id,p])=>{const rank=1+ranking.filter(([,r])=>r.score>p.score).length;return '<div class="sr-podium-card '+(rank===1?'first':'')+'" data-mkm22-aura="'+Math.min(3,Math.floor(mkm22Streak(p,mkm22ReviewIndex(g))/3))+'"><div class="sr-podium-rank">'+(rank===1?'🏆 ':'')+'อันดับ '+rank+'</div>'+mkmRaceAvatar(g,p.avatar,id,'large')+'<div class="sr-podium-name">'+mkmRaceName(g,p.name)+'</div><div class="sr-podium-score">'+Number(p.score||0).toLocaleString('th-TH')+'</div></div>';}).join('')+'</div>';
}

function srButton(id,label,color='bg-white text-indigo-800'){const style=color.includes('green')?'primary':color.includes('red')?'danger':color.includes('amber')?'amber':'secondary';return '<button id="'+id+'" class="sr-btn sr-btn-'+style+'">'+label+'</button>';}

function srHeader(right=''){return '<div class="sr-top"><div class="sr-brand"><span class="sr-live-dot"></span>MKM QUIZ • เกมสด</div>'+right+'</div>';}

function srSelf(...args){return mkm28GameModule.srSelf(...args);}

function srAnswerStats(...args){return mkm28GameModule.srAnswerStats(...args);}

function srRender(...args){return mkm28GameModule.srRender(...args);}

function srUpdateCounter(...args){return mkm28GameModule.srUpdateCounter(...args);}

function srTick(...args){return mkm28GameModule.srTick(...args);}

function srAction(...args){return mkm28GameModule.srAction(...args);}

async function srHostChange(){return undefined;}

async function srKick(){return undefined;}

async function srAdvance(){return undefined;}

function srSubmit(...args){return mkm28GameModule.srSubmit(...args);}

async function srClose(){return undefined;}

fqSetup();


let mkm28GameModule,mkm28GameJob;function mkm28LoadGameModes(){if(mkm28GameModule)return Promise.resolve(mkm28GameModule);if(!mkm28GameJob)mkm28GameJob=import('./modules/game-modes.js?v=29.3').then(m=>mkm28GameModule=m).catch(e=>{mkm28GameJob=null;throw e;});return mkm28GameJob;}
// V29 Power Zone integration — loaded only in a configured room.
let mkm29Module=null,mkm29Job=null,mkm29RenderToken=0;
function mkm29LoadPower(){
 if(mkm29Module)return Promise.resolve(mkm29Module);
 if(!mkm29Job)mkm29Job=import('./modules/power-zone.js?v=29.3-final').then(m=>mkm29Module=m).catch(e=>{mkm29Job=null;throw e;});
 return mkm29Job;
}
function mkm29Enabled(g){return !!(g?.pzConfig?.power||g?.pzConfig?.market);}
function mkm29RoomPath(id,live){return live?srPath(id):'artifacts/'+appId+'/public/data/syncGames/'+id;}
function mkm29Roster(g,players,live){return Object.entries(players||{}).filter(([,p])=>p?.name&&p.status!=='inactive').map(([id,p])=>({id:live?id:p.name,p,label:live?(g.raceJoinMode==='nickname'?p.name:mkmGivenName(p.name)):(syncAnonEnabled(g)&&!g.isAnonymousRevealed?(g.playerNicknames?.[p.name]||'ผู้เล่น'):mkmGivenName(p.name)),original:srAvatarNormalize(p.avatar,live?id:'sync:'+p.name)}));}
function mkm29QuestionMarket(g){return !!(g?.pzConfig?.market&&g.pzConfig.marketPhase==='question');}
function mkm29Lock(g){return !!(g?.pzConfig?.power||(g?.pzConfig?.market&&g.pzConfig.marketPhase!=='question'));}
function mkm29CanAdvance(g){if(!mkm29Lock(g)||g.pzErrorRound===g.currentQuestionIndex)return true;if(!g.pz||g.pz.round!==g.currentQuestionIndex||g.pz.stage==='question')return false;const a=g.pzOpenedAt;const t=typeof a==='number'?a:a?.toMillis?.()??(typeof a?.seconds==='number'?a.seconds*1000+(a.nanoseconds||0)/1e6:null);return t!==null&&t!==undefined&&Date.now()>=t+30000;}
function mkm29QuestionTimeOK(g,live,p){if(!live&&g.timerMode!=='per_question')return true;const t=srTs(g.questionDisplayedAt);return t!==null&&Date.now()<t+Number(g.timerDuration)*1000+(live?0:Number(p?.timeBonusThisQuestion||0));}
async function mkm29Submit(id,live,actor,kind,item,args,round){
 const mod=await mkm29LoadPower();
 if(live){if(actor!==srUid()||srState?.id!==id||srState?.role!=='student')throw Error('ไม่มีสิทธิ์');}
 else if(currentMode!=='student'||currentLiveGameId!==id||!localTeamPlayers.includes(actor))throw Error('ไม่มีสิทธิ์');
 const ref=doc(db,mkm29RoomPath(id,live));
 return runTransaction(db,async tx=>{
  const snap=await tx.get(ref),g=snap.data();
  if(!g||g.currentQuestionIndex!==round||!mkm29Enabled(g))throw Error('ข้อเปลี่ยนแล้ว');
  const question=kind==='market'&&mkm29QuestionMarket(g);
  if(question){if(g.status!=='question')throw Error('หมดเวลาซื้อไอเทมในข้อนี้');}
  else{if(g.status!==(live?'summary':'results')||g.pz?.round!==round||g.pz.stage==='question')throw Error('ข้อเปลี่ยนแล้ว');const t=mod.remaining(g);if(t===null||t<=0)throw Error('หมดเวลาใช้สิทธิ์');}
  let playerRef=null,actualBalance,player;
  if(live){player=g.players?.[actor];if(player?.status!=='active')throw Error('ไม่พบผู้เล่น');if(question&&player.pending?.index===round)throw Error('ส่งคำตอบแล้ว');}
  else{playerRef=doc(db,mkm29RoomPath(id,false)+'/players/'+actor);player=(await tx.get(playerRef)).data();if(!player||player.status==='inactive'||player.name!==actor)throw Error('ไม่พบผู้เล่น');actualBalance=player.totalPoints||0;if(question&&(player.answers||[]).some(a=>a.questionIndex===round))throw Error('ส่งคำตอบแล้ว');}
  if(question&&!mkm29QuestionTimeOK(g,live,player))throw Error('หมดเวลาซื้อไอเทมในข้อนี้');
  const roster=live?g.players:{...Object.fromEntries((g.publicLeaderboard||[]).map(p=>[p.name,p])),[actor]:player};
  const state=question?mod.prepareQuestion(g,mkm29Roster(g,roster,live),live):g.pz;
  if(args.avatar)args={...args,avatar:srAvatarNormalize(args.avatar,actor)};
  const out=mod.apply(state,g.pzConfig,actor,kind,item,args,actualBalance),patch={pz:out.state};
  if(!live&&out.cost){
   tx.update(playerRef,{totalPoints:actualBalance-out.cost,pointsLastRound:actualBalance-out.cost});
   if(Array.isArray(g.publicLeaderboard))patch.publicLeaderboard=g.publicLeaderboard.map(p=>p.name===actor?{...p,totalPoints:actualBalance-out.cost,pointsLastRound:actualBalance-out.cost}:p);
  }
  tx.update(ref,patch);
 });
}
function mkm29SetWaiting(root,text){
 const b=root?.querySelector('#next-sync-question-btn,#sr-next');if(b){if(!b.dataset.pzText)b.dataset.pzText=b.textContent;b.disabled=true;b.textContent=text;}
}
function mkm29Status(root,message,retry){
 let box=root.querySelector('.pz-status');if(!box){box=document.createElement('div');box.className='pz-status';box.style.cssText='width:100%;box-sizing:border-box;background:#16384f;color:#fff;border:1px solid #71abc9;border-radius:12px;padding:10px;margin:10px 0;font-size:.9rem;text-align:center';root.prepend(box);}
 box.textContent=message;if(retry){const b=document.createElement('button');b.type='button';b.className='ml-2 p-2 rounded bg-white text-indigo-800';b.textContent='ลองโหลดใหม่';b.onclick=retry;box.append(b);}
}
function mkm29Context(g,root,live,role,ids,id){return {g,root,room:(live?'live:':'sync:')+id,role,live,ids,showAvatars:g.showAvatars!==false,key:mkm22Key,avatar:(v,seed,size)=>srAvatarHTML(v,seed,size),makerHTML:srAvatarMakerHTML,maker:srAvatarMaker,submit:(...args)=>mkm29Submit(id,live,...args),history:role==='admin'?async()=>{const events=(g.pz?.events||[]).map(x=>x.msg).join('\n');return (events||'ยังไม่มีรายการ')+'\nรายการพลังลึกลับไม่เก็บชื่อผู้กระทำในข้อมูลห้องสาธารณะ';}:null};}
function mkm29QuestionContext(mod,g,root,live,ids,id){
 const actor=live?ids.find(x=>g.players?.[x]?.status==='active'&&g.players[x].pending?.index!==g.currentQuestionIndex):ids.find(x=>g.players?.[x]&&g.players[x].status!=='inactive'&&!(g.players[x].answers||[]).some(a=>a.questionIndex===g.currentQuestionIndex));
 if(!actor||(!live&&!root.classList.contains('sync19-question-screen')))return null;
 const roster=live?g.players:{...Object.fromEntries((g.publicLeaderboard||[]).map(p=>[p.name,p])),[actor]:g.players[actor]};
 const state=mod.prepareQuestion(g,mkm29Roster(g,roster,live),live);
 return {...mkm29Context({...g,pz:state},root,live,'student',[actor],id),timeBonus:live?0:g.players[actor]?.timeBonusThisQuestion||0};
}
async function mkm29OpenQuestionMarket(g,actor){
 try{const mod=await mkm29LoadPower(),root=liveGameView.querySelector('.sync19-question-screen'),fresh=cachedGameData;
  if(!root||fresh?.status!=='question'||fresh.currentQuestionIndex!==g.currentQuestionIndex)throw Error('ข้อเปลี่ยนแล้ว');
  const latest={...fresh,players:cachedPlayerData};const c=mkm29QuestionContext(mod,latest,root,false,[actor],currentLiveGameId);
  if(!c||!mod.openQuestionMarket(c))throw Error('หมดเวลาซื้อ หรือใช้สิทธิ์ซื้อไอเทมข้อนี้แล้ว');
 }catch(e){showMessage(e.message||'เปิดไอเทมไม่สำเร็จ');}
}
const MKM29_CURSE_LABEL={steal:'👻 ถูกขโมยตัวละคร',egg:'🥚 คำสาปไข่',ice:'🧊 ยุคน้ำแข็ง',flip:'🙃 กลับหัว',shrink:'🤏 พลังย่อส่วน',swap:'🔄 สลับร่าง',zombie:'🧟 เชื้อซอมบี้',box:'📦 กล่องจำศีล',wand:'🧙 ไม้กายสิทธิ์'};
const MKM29_GAME24_BANK=[[1,1,1,8],[1,1,2,6],[1,1,2,7],[1,1,2,8],[1,1,2,9],[1,1,3,4],[1,1,3,5],[1,1,3,6],[1,1,3,7],[1,1,3,8],[1,1,3,9],[1,1,4,4],[1,1,4,5],[1,1,4,6],[1,1,4,7],[1,1,4,8],[1,1,4,9],[1,1,5,5],[1,1,5,6],[1,1,5,7],[1,1,5,8],[1,1,6,6],[1,1,6,8],[1,1,6,9],[1,1,8,8],[1,2,2,4],[1,2,2,5],[1,2,2,6],[1,2,2,7],[1,2,2,8],[1,2,2,9],[1,2,3,3],[1,2,3,4],[1,2,3,5],[1,2,3,6],[1,2,3,7],[1,2,3,8],[1,2,3,9],[1,2,4,4],[1,2,4,5],[1,2,4,6],[1,2,4,7],[1,2,4,8],[1,2,4,9],[1,2,5,5],[1,2,5,6],[1,2,5,7],[1,2,5,8],[1,2,5,9],[1,2,6,6],[1,2,6,7],[1,2,6,8],[1,2,6,9],[1,2,7,7],[1,2,7,8],[1,2,7,9],[1,2,8,8],[1,2,8,9],[1,3,3,3],[1,3,3,4],[1,3,3,5],[1,3,3,6],[1,3,3,7],[1,3,3,8],[1,3,3,9],[1,3,4,4],[1,3,4,5],[1,3,4,6],[1,3,4,7],[1,3,4,8],[1,3,4,9],[1,3,5,6],[1,3,5,7],[1,3,5,8],[1,3,5,9],[1,3,6,6],[1,3,6,7],[1,3,6,8],[1,3,6,9],[1,3,7,7],[1,3,7,8],[1,3,7,9],[1,3,8,8],[1,3,8,9],[1,3,9,9],[1,4,4,4],[1,4,4,5],[1,4,4,6],[1,4,4,7],[1,4,4,8],[1,4,4,9],[1,4,5,5],[1,4,5,6],[1,4,5,7],[1,4,5,8],[1,4,5,9],[1,4,6,6],[1,4,6,7],[1,4,6,8],[1,4,6,9],[1,4,7,7],[1,4,7,8],[1,4,7,9],[1,4,8,8],[1,4,8,9],[1,5,5,5],[1,5,5,6],[1,5,5,9],[1,5,6,6],[1,5,6,7],[1,5,6,8],[1,5,6,9],[1,5,7,8],[1,5,7,9],[1,5,8,8],[1,5,8,9],[1,5,9,9],[1,6,6,6],[1,6,6,8],[1,6,6,9],[1,6,7,9],[1,6,8,8],[1,6,8,9],[1,6,9,9],[1,7,7,9],[1,7,8,8],[1,7,8,9],[1,7,9,9],[1,8,8,8],[1,8,8,9],[2,2,2,3],[2,2,2,4],[2,2,2,5],[2,2,2,7],[2,2,2,8],[2,2,2,9],[2,2,3,3],[2,2,3,4],[2,2,3,5],[2,2,3,6],[2,2,3,7],[2,2,3,8],[2,2,3,9],[2,2,4,4],[2,2,4,5],[2,2,4,6],[2,2,4,7],[2,2,4,8],[2,2,4,9],[2,2,5,5],[2,2,5,6],[2,2,5,7],[2,2,5,8],[2,2,5,9],[2,2,6,6],[2,2,6,7],[2,2,6,8],[2,2,6,9],[2,2,7,7],[2,2,7,8],[2,2,8,8],[2,2,8,9],[2,3,3,3],[2,3,3,5],[2,3,3,6],[2,3,3,7],[2,3,3,8],[2,3,3,9],[2,3,4,4],[2,3,4,5],[2,3,4,6],[2,3,4,7],[2,3,4,8],[2,3,4,9],[2,3,5,5],[2,3,5,6],[2,3,5,7],[2,3,5,8],[2,3,5,9],[2,3,6,6],[2,3,6,7],[2,3,6,8],[2,3,6,9],[2,3,7,7],[2,3,7,8],[2,3,7,9],[2,3,8,8],[2,3,8,9],[2,3,9,9],[2,4,4,4],[2,4,4,5],[2,4,4,6],[2,4,4,7],[2,4,4,8],[2,4,4,9],[2,4,5,5],[2,4,5,6],[2,4,5,7],[2,4,5,8],[2,4,5,9],[2,4,6,6],[2,4,6,7],[2,4,6,8],[2,4,6,9],[2,4,7,7],[2,4,7,8],[2,4,7,9],[2,4,8,8],[2,4,8,9],[2,4,9,9],[2,5,5,7],[2,5,5,8],[2,5,5,9],[2,5,6,6],[2,5,6,7],[2,5,6,8],[2,5,6,9],[2,5,7,7],[2,5,7,8],[2,5,7,9],[2,5,8,8],[2,5,8,9],[2,6,6,6],[2,6,6,7],[2,6,6,8],[2,6,6,9],[2,6,7,8],[2,6,7,9],[2,6,8,8],[2,6,8,9],[2,6,9,9],[2,7,7,8],[2,7,8,8],[2,7,8,9],[2,8,8,8],[2,8,8,9],[2,8,9,9],[3,3,3,3],[3,3,3,4],[3,3,3,5],[3,3,3,6],[3,3,3,7],[3,3,3,8],[3,3,3,9],[3,3,4,4],[3,3,4,5],[3,3,4,6],[3,3,4,7],[3,3,4,8],[3,3,4,9],[3,3,5,5],[3,3,5,6],[3,3,5,7],[3,3,5,9],[3,3,6,6],[3,3,6,7],[3,3,6,8],[3,3,6,9],[3,3,7,7],[3,3,7,8],[3,3,7,9],[3,3,8,8],[3,3,8,9],[3,3,9,9],[3,4,4,4],[3,4,4,5],[3,4,4,6],[3,4,4,7],[3,4,4,8],[3,4,4,9],[3,4,5,5],[3,4,5,6],[3,4,5,7],[3,4,5,8],[3,4,5,9],[3,4,6,6],[3,4,6,8],[3,4,6,9],[3,4,7,7],[3,4,7,8],[3,4,7,9],[3,4,8,9],[3,4,9,9],[3,5,5,6],[3,5,5,7],[3,5,5,8],[3,5,5,9],[3,5,6,6],[3,5,6,7],[3,5,6,8],[3,5,6,9],[3,5,7,8],[3,5,7,9],[3,5,8,8],[3,5,8,9],[3,5,9,9],[3,6,6,6],[3,6,6,7],[3,6,6,8],[3,6,6,9],[3,6,7,7],[3,6,7,8],[3,6,7,9],[3,6,8,8],[3,6,8,9],[3,6,9,9],[3,7,7,7],[3,7,7,8],[3,7,7,9],[3,7,8,8],[3,7,8,9],[3,7,9,9],[3,8,8,8],[3,8,8,9],[3,8,9,9],[3,9,9,9],[4,4,4,4],[4,4,4,5],[4,4,4,6],[4,4,4,7],[4,4,4,8],[4,4,4,9],[4,4,5,5],[4,4,5,6],[4,4,5,7],[4,4,5,8],[4,4,6,8],[4,4,6,9],[4,4,7,7],[4,4,7,8],[4,4,7,9],[4,4,8,8],[4,4,8,9],[4,5,5,5],[4,5,5,6],[4,5,5,7],[4,5,5,8],[4,5,5,9],[4,5,6,6],[4,5,6,7],[4,5,6,8],[4,5,6,9],[4,5,7,7],[4,5,7,8],[4,5,7,9],[4,5,8,8],[4,5,8,9],[4,5,9,9],[4,6,6,6],[4,6,6,7],[4,6,6,8],[4,6,6,9],[4,6,7,7],[4,6,7,8],[4,6,7,9],[4,6,8,8],[4,6,8,9],[4,6,9,9],[4,7,7,7],[4,7,7,8],[4,7,8,8],[4,7,8,9],[4,7,9,9],[4,8,8,8],[4,8,8,9],[4,8,9,9],[5,5,5,5],[5,5,5,6],[5,5,5,9],[5,5,6,6],[5,5,6,7],[5,5,6,8],[5,5,7,7],[5,5,7,8],[5,5,8,8],[5,5,8,9],[5,5,9,9],[5,6,6,6],[5,6,6,7],[5,6,6,8],[5,6,6,9],[5,6,7,7],[5,6,7,8],[5,6,7,9],[5,6,8,8],[5,6,8,9],[5,6,9,9],[5,7,7,9],[5,7,8,8],[5,7,8,9],[5,8,8,8],[5,8,8,9],[6,6,6,6],[6,6,6,8],[6,6,6,9],[6,6,7,9],[6,6,8,8],[6,6,8,9],[6,7,8,9],[6,7,9,9],[6,8,8,8],[6,8,8,9],[6,8,9,9],[7,8,8,9]];
const mkm29PodiumPickState=new Map();
function mkm29RollGame24(){const base=MKM29_GAME24_BANK[Math.floor(Math.random()*MKM29_GAME24_BANK.length)];const arr=[...base];for(let i=arr.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[arr[i],arr[j]]=[arr[j],arr[i]];}return arr;}
function mkm29RollMul(){return 2+Math.floor(Math.random()*11);}
function mkm29MountPodiumCurses(root,g){
 if(!root||g?.status!=='podium'||g.bossMode||['exam_strict','competition'].includes(g.gameVariant)||!mkm29Enabled(g)||!Array.isArray(g.pz?.entries))return;
 root.querySelectorAll('.pz-podium-curses').forEach(e=>e.remove());
 const realName=e=>{const raw=g.players?.[e.id]?.name||(Array.isArray(g.publicLeaderboard)?g.publicLeaderboard.find(x=>x?.name===e.id)?.name:null)||e.id;return mkmGivenName(raw)||String(raw||e.label||e.id);};
 const cursed=g.pz.entries.filter(e=>e&&e.active!==false&&e.curse).sort((a,b)=>realName(a).localeCompare(realName(b),'th'));
 const box=document.createElement('section');box.className='pz-podium-curses';
 if(!cursed.length){
  box.style.cssText='width:100%;max-width:820px;margin:16px auto;padding:14px 18px;border-radius:16px;background:linear-gradient(135deg,#065f46,#0f766e);color:#ecfdf5;border:1px solid #34d39980;text-align:center;font-weight:700;box-shadow:0 6px 20px rgba(0,0,0,.2)';
  box.innerHTML='✨ ทุกคนรอดพ้นคำสาปครบทุกคน! ไม่มีใครต้องทำกิจกรรมพิเศษทางคณิตศาสตร์';
 }else{
  box.style.cssText='width:100%;max-width:820px;margin:16px auto;padding:16px 18px;border-radius:16px;background:linear-gradient(135deg,#3b0764ee,#581c87ee);color:#faf5ff;border:2px solid #c084fc88;text-align:left;box-shadow:0 8px 24px rgba(0,0,0,.28)';
  const roomKey=String(g.gamePin||currentLiveGameId||'podium');
  const renderResult=st=>{
   if(!st)return '<div style="margin-top:8px;font-size:12px;color:#e9d5ff;opacity:.85">เลือกกิจกรรมด้านบนเพื่อสุ่มโจทย์</div>';
   if(st.mode==='mul')return '<div style="margin-top:8px;display:flex;align-items:center;justify-content:space-between;gap:8px;background:rgba(254,243,199,.18);border:1px solid #fde68a88;border-radius:10px;padding:8px 11px"><span style="font-size:17px;font-weight:900;color:#fde68a">แม่ '+st.val+' (กลับหลัง)</span><button type="button" data-pz-reroll="mul" style="background:rgba(255,255,255,.16);color:#fff;border:1px solid rgba(255,255,255,.3);border-radius:8px;padding:4px 9px;font-size:12px;font-weight:700;cursor:pointer">สุ่มใหม่</button></div>';
   return '<div style="margin-top:8px;display:flex;align-items:center;justify-content:space-between;gap:8px;background:rgba(20,184,166,.2);border:1px solid #5eead488;border-radius:10px;padding:8px 11px"><div style="display:flex;gap:6px;flex-wrap:wrap">'+st.val.map(d=>'<span style="display:inline-grid;place-items:center;width:34px;height:36px;border-radius:8px;background:#fff;color:#0f172a;font-size:20px;font-weight:900;box-shadow:0 2px 4px rgba(0,0,0,.2)">'+d+'</span>').join('')+'</div><button type="button" data-pz-reroll="g24" style="background:rgba(255,255,255,.16);color:#fff;border:1px solid rgba(255,255,255,.3);border-radius:8px;padding:4px 9px;font-size:12px;font-weight:700;cursor:pointer">สุ่มใหม่</button></div>';
  };
  const items=cursed.map(e=>{
   const pid=String(e.id),key=roomKey+':'+pid,st=mkm29PodiumPickState.get(key);
   const name=srE(realName(e)),curse=srE(MKM29_CURSE_LABEL[e.curse]||e.curse);
   const mulActive=st?.mode==='mul',g24Active=st?.mode==='g24';
   return '<div class="pz-curse-card" data-pz-key="'+srE(key)+'" style="background:rgba(15,23,42,.48);border:1px solid rgba(255,255,255,.18);border-radius:12px;padding:10px 12px">'
    +'<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap"><span style="font-weight:800;font-size:15px">'+name+'</span><span style="background:#fde68a;color:#451a03;border-radius:999px;padding:3px 10px;font-size:12px;font-weight:800;white-space:nowrap">'+curse+'</span></div>'
    +'<div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:8px">'
    +'<button type="button" data-pz-pick="mul" style="border-radius:9px;padding:7px 8px;font-size:13px;font-weight:800;cursor:pointer;border:1px solid '+(mulActive?'#fde68a':'rgba(255,255,255,.25)')+';background:'+(mulActive?'#f59e0b':'rgba(255,255,255,.12)')+';color:'+(mulActive?'#1e1b4b':'#fff')+'">✖️ ท่องสูตรคูณกลับหลัง</button>'
    +'<button type="button" data-pz-pick="g24" style="border-radius:9px;padding:7px 8px;font-size:13px;font-weight:800;cursor:pointer;border:1px solid '+(g24Active?'#5eead4':'rgba(255,255,255,.25)')+';background:'+(g24Active?'#14b8a6':'rgba(255,255,255,.12)')+';color:'+(g24Active?'#042f2e':'#fff')+'">🎲 เกม 24</button>'
    +'</div><div class="pz-curse-out">'+renderResult(st)+'</div></div>';
  }).join('');
  box.innerHTML='<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:8px"><h3 style="margin:0;font-size:18px;font-weight:900;color:#fde68a">🔮 รายชื่อผู้ที่ยังติดคำสาปเมื่อจบเกม ('+cursed.length+' คน)</h3></div><div style="background:rgba(254,243,199,.14);border:1px solid #fde68a55;border-radius:11px;padding:9px 12px;margin-bottom:12px;font-size:13.5px;line-height:1.45;color:#fef3c7"><b>📐 กิจกรรมพิเศษทางคณิตศาสตร์:</b> ให้นักเรียนเลือก <b>ท่องสูตรคูณกลับหลัง (แม่ 2–12)</b> หรือ <b>เกม 24</b> เพื่อสุ่มโจทย์ทันที</div><div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:10px">'+items+'</div>';
  box.addEventListener('click',ev=>{
   const pickBtn=ev.target.closest('button[data-pz-pick],button[data-pz-reroll]');if(!pickBtn)return;
   const card=pickBtn.closest('.pz-curse-card');if(!card)return;
   const key=card.dataset.pzKey,mode=pickBtn.dataset.pzPick||pickBtn.dataset.pzReroll;
   const st=mode==='mul'?{mode:'mul',val:mkm29RollMul()}:{mode:'g24',val:mkm29RollGame24()};
   mkm29PodiumPickState.set(key,st);
   const out=card.querySelector('.pz-curse-out');if(out)out.innerHTML=renderResult(st);
   const bMul=card.querySelector('button[data-pz-pick="mul"]'),b24=card.querySelector('button[data-pz-pick="g24"]');
   if(bMul){const on=mode==='mul';bMul.style.background=on?'#f59e0b':'rgba(255,255,255,.12)';bMul.style.color=on?'#1e1b4b':'#fff';bMul.style.borderColor=on?'#fde68a':'rgba(255,255,255,.25)';}
   if(b24){const on=mode==='g24';b24.style.background=on?'#14b8a6':'rgba(255,255,255,.12)';b24.style.color=on?'#042f2e':'#fff';b24.style.borderColor=on?'#5eead4':'rgba(255,255,255,.25)';}
  });
 }
 const btn=root.querySelector('#close-game-final-btn,#student-back-to-home-btn,#sr-card-back,#sr-back,#student-exit-game-btn');
 const target=btn?.closest('.sr-actions')||btn?.parentElement;
 if(target&&target!==root)target.before(box);else root.append(box);
}
function mkm29Render(g,live,role,ids,id){
 const token=++mkm29RenderToken,root=liveGameView.querySelector('.sync19-game,.sr-game');
 if(g.status!=='question')document.getElementById('black-market-modal')?.classList.add('hidden');
 const summary=g.status===(live?'summary':'results'),question=g.status==='question'&&role==='student'&&mkm29QuestionMarket(g);
 if(!root||(!summary&&!question)){mkm29Module?.unmount();if(root){root.querySelectorAll('.pz-panel,.pz-status,.pz-stolen,.pz-question-market,.pz-podium-curses').forEach(e=>e.remove());if(g.status==='podium')mkm29MountPodiumCurses(root,g);}return;}
 if(question){
  void mkm29LoadPower().then(mod=>{if(token!==mkm29RenderToken||!root.isConnected)return;const c=mkm29QuestionContext(mod,g,root,live,ids,id);if(!c){mod.unmount();return;}mod.mountQuestion(c,!!root.querySelector('#open-market-btn'));}).catch(e=>{if(token===mkm29RenderToken&&root.isConnected)mkm29Status(root,'โหลดไอเทมตลาดมืดไม่สำเร็จ',()=>mkm29Render(g,live,role,ids,id));});return;
 }
 if(!mkm29Enabled(g)){mkm29Module?.unmount();if(!g.cardMode&&!g.bossMode)mkm29Status(root,g.pzConfig?.disabledReason||(!g.pzConfig?'ห้องนี้สร้างก่อน V29 • สร้างห้องใหม่เพื่อใช้ Power Zone':'Power Zone และไอเทมตัวละครปิดสำหรับห้องนี้'));return;}
 if(g.pzErrorRound===g.currentQuestionIndex){mkm29Module?.unmount();mkm29Status(root,'เตรียม Power Zone ไม่สำเร็จในข้อนี้ • ระบบจะลองใหม่ในข้อถัดไป');return;}
 if(!g.pz||g.pz.round!==g.currentQuestionIndex||g.pz.stage==='question'){
  mkm29Module?.unmount();mkm29Status(root,'กำลังเตรียมสิทธิ์พิเศษประจำข้อ…');
  if(role==='admin'&&mkm29Lock(g)&&(live||g.scoresCalculated))mkm29SetWaiting(root,'กำลังเตรียม Power Zone…');return;
 }
 if(role==='admin'&&!mkm29CanAdvance(g))mkm29SetWaiting(root,'🔒 รอนับเวลา Power Zone');
 void mkm29LoadPower().then(mod=>{
  if(token!==mkm29RenderToken||!root.isConnected)return;
  root.querySelector('.pz-status')?.remove();mod.mount(mkm29Context(g,root,live,role,ids,id));
 }).catch(e=>{console.warn('Power Zone',e);if(token!==mkm29RenderToken||!root.isConnected)return;
  mkm29Status(root,'โหลด Power Zone ไม่สำเร็จ',()=>mkm29Render(g,live,role,ids,id));
  if(role==='admin'){const b=root.querySelector('#next-sync-question-btn,#sr-next');if(b){b.disabled=!mkm29CanAdvance(g);if(b.disabled){const t=srTs(g.pzOpenedAt);if(t!==null)setTimeout(()=>{if(token===mkm29RenderToken&&b.isConnected&&mkm29CanAdvance(g)){b.disabled=false;b.textContent=b.dataset.pzText||'ข้อต่อไป →';}},Math.max(0,t+30000-Date.now())+100);}else b.textContent=b.dataset.pzText||'ข้อต่อไป →';}}
 });
}
function mkm29KahootReceive(snapshot){
 if(snapshot?.hasPendingWrites)return;
 const show=snapshot?.data?.showKahootJoin===true;
 const btn=document.getElementById('kc-student-open');if(btn){btn.hidden=!show;btn.style.display=show?'':'none';}
 const control=document.getElementById('mkm29-kahoot-switch');if(control&&!snapshot?.hasPendingWrites)control.checked=show;
}

mkmMathBind();
mkm22Bind();
initialize();

export { cardChoices, cardLiveTimeLabel, cardQuestionType, currentQuestionIndex, db, doc, fqFractionDisplay, getDocFromServer, liveGameView, mkm22Streak, mkm27PatchList, mkmAvatarsOn, mkmMathField, mkmRaceAvatar, mkmRaceName, onetComplexHTML, onetComplexRead, runTransaction, serverTimestamp, showMessage, srAdvance, srAnswerText, srApplyGame, srBase, srButton, srClear, srClose, srE, srEditAvatar, srHeader, srHostChange, srKick, srLeaderboard, srLeave, srModeLabel, srPath, srPodium, srRank, srState, srTs, srUid, syncQuestionImageHTML };
