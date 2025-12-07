// script.js

// تشفير كلمة المرور SHA-256
async function hashPassword(password) {
    const msgUint8 = new TextEncoder().encode(password);
    const hashBuffer = await crypto.subtle.digest('SHA-256', msgUint8);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2,'0')).join('');
}

// تهيئة كلمة المرور الافتراضية
async function initPassword() {
    if (!localStorage.getItem('appPassword')) {
        const defaultPassword = "1234";
        const hashed = await hashPassword(defaultPassword);
        localStorage.setItem('appPassword', hashed);
    }
}
initPassword();

const loginScreen = document.getElementById('loginScreen');
const loginBtn = document.getElementById('loginBtn');
const passwordInput = document.getElementById('passwordInput');
const loginError = document.getElementById('loginError');

loginBtn.addEventListener('click', async () => {
    const input = passwordInput.value.trim();
    const hashedInput = await hashPassword(input);
    const storedHash = localStorage.getItem('appPassword');

    if (hashedInput === storedHash) {
        loginScreen.style.display = 'none';
    } else {
        loginError.textContent = "كلمة المرور غير صحيحة!";
        passwordInput.value = '';
    }
});

// تغيير كلمة المرور
document.getElementById('changePasswordBtn').addEventListener('click', async () => {
    const oldPass = prompt("أدخل كلمة المرور الحالية:");
    if (!oldPass) return;
    const oldHash = await hashPassword(oldPass);
    if (oldHash !== localStorage.getItem('appPassword')) {
        showToast("كلمة المرور الحالية غير صحيحة!", false);
        return;
    }
    const newPass = prompt("أدخل كلمة المرور الجديدة:");
    if (!newPass) return;
    const newHash = await hashPassword(newPass);
    localStorage.setItem('appPassword', newHash);
    showToast("تم تغيير كلمة المرور بنجاح!");
});

// البيانات
let cards = localStorage.getItem('cards') ? JSON.parse(atob(localStorage.getItem('cards'))) : [];

const cardForm = document.getElementById('card-form');
const cardsContainer = document.getElementById('cardsContainer');
const searchInput = document.getElementById('searchInput');

const modal = document.getElementById('cardModal');
const modalFront = document.getElementById('modalFront');
const modalBack = document.getElementById('modalBack');
const modalName = document.getElementById('modalName');
const modalCIN = document.getElementById('modalCIN');
const closeModal = document.querySelector('.close');

function toBase64(file) {
    return new Promise((resolve,reject)=>{
        const reader=new FileReader();
        reader.readAsDataURL(file);
        reader.onload = ()=> resolve(reader.result);
        reader.onerror = error => reject(error);
    });
}

function fuzzyMatch(query,text){
    query=query.toLowerCase(); text=text.toLowerCase();
    let index=0;
    for(let i=0;i<text.length;i++){ if(text[i]===query[index]) index++; if(index===query.length) return true; }
    return false;
}

function highlightMatch(text,query){
    if(!query) return text;
    const regex=new RegExp(`(${query})`,'gi');
    return text.replace(regex,'<span class="highlight">$1</span>');
}

function showToast(message,success=true){
    const toast=document.getElementById('toast');
    toast.textContent=message;
    toast.style.backgroundColor=success?'#4BB543':'#e74c3c';
    toast.className="toast show";
    setTimeout(()=>{toast.className=toast.className.replace("show","");},3000);
}

// حفظ البطاقة
cardForm.addEventListener('submit', async(e)=>{
    e.preventDefault();
    const fullName=document.getElementById('fullName').value.trim();
    const cin=document.getElementById('cin').value.trim();
    const frontImgFile=document.getElementById('frontImg').files[0];
    const backImgFile=document.getElementById('backImg').files[0];

    if(!fullName || !cin || !frontImgFile || !backImgFile){ showToast("الرجاء إدخال جميع البيانات!",false); return; }

    if(cards.some(card=>card.cin===cin)){ showToast("رقم البطاقة موجود مسبقاً!",false); return; }

    const frontImg=await toBase64(frontImgFile);
    const backImg=await toBase64(backImgFile);

    const newCard={id:Date.now(),fullName,cin,frontImg,backImg};
    cards.push(newCard);
    localStorage.setItem('cards',btoa(JSON.stringify(cards)));
    cardForm.reset();
    renderCards();
    showToast("تم حفظ البطاقة بنجاح!");
});

function renderCards(filteredCards=null,query=''){
    const data=filteredCards||cards;
    cardsContainer.innerHTML='';
    if(data.length===0){ cardsContainer.innerHTML='<p>لا توجد بطاقات.</p>'; return; }
    data.forEach(card=>{
        const cardDiv=document.createElement('div');
        cardDiv.className='card';
        cardDiv.innerHTML=`
            <div class="card-images">
                <img src="${card.frontImg}" alt="الوجه">
                <img src="${card.backImg}" alt="الخلف">
            </div>
            <h3>${highlightMatch(card.fullName,query)}</h3>
            <p>رقم البطاقة: ${highlightMatch(card.cin,query)}</p>
            <button class="edit" onclick="editCard(${card.id})">تعديل</button>
            <button class="delete" onclick="deleteCard(${card.id})">حذف</button>
        `;
        cardDiv.querySelector('.card-images').addEventListener('click',()=>{ modalFront.src=card.frontImg; modalBack.src=card.backImg; modalName.textContent=card.fullName; modalCIN.textContent="رقم البطاقة: "+card.cin; modal.style.display='block'; });
        cardsContainer.appendChild(cardDiv);
    });
}

function deleteCard(id){
    if(!confirm('هل أنت متأكد من حذف البطاقة؟')) return;
    cards=cards.filter(c=>c.id!==id);
    localStorage.setItem('cards',btoa(JSON.stringify(cards)));
    renderCards();
    showToast("تم حذف البطاقة!",false);
}

function editCard(id){
    const card=cards.find(c=>c.id===id);
    if(!card) return;
    const newName=prompt('أدخل الإسم الجديد:',card.fullName);
    const newCIN=prompt('أدخل رقم البطاقة الجديد:',card.cin);
    if(newCIN && newCIN!==card.cin && cards.some(c=>c.cin===newCIN)){ showToast("رقم البطاقة موجود مسبقاً!",false); return; }
    if(newName) card.fullName=newName;
    if(newCIN) card.cin=newCIN;
    localStorage.setItem('cards',btoa(JSON.stringify(cards)));
    renderCards();
    showToast("تم تعديل البطاقة بنجاح!");
}

searchInput.addEventListener('input',()=>{
    const query=searchInput.value.trim().toLowerCase();
    if(!query) return renderCards();
    const filtered=cards.filter(c=>fuzzyMatch(query,c.fullName)||fuzzyMatch(query,c.cin));
    renderCards(filtered,query);
});

closeModal.addEventListener('click',()=>modal.style.display='none');
window.addEventListener('click',(e)=>{if(e.target===modal) modal.style.display='none';});

renderCards();
