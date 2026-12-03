import { fetchCharacter, deleteCharacter, updateCharacter } from './query/api.js';

const token = localStorage.getItem('token');
if (!token) window.location.href = 'login.html';

document.getElementById('logoutBtn').addEventListener('click', function (e) {
    e.preventDefault();
    localStorage.removeItem('token');
    localStorage.removeItem('refreshToken');
    window.location.href = 'index.html';
});

const elements = {
    preview: document.getElementById('playerPreview'),
    colorInput: document.getElementById('colorInput'),
    skinInput: document.getElementById('skinInput'),
    saveBtn: document.getElementById('saveBtn'),
    clearBtn: document.getElementById('clearSkinBtn'),
    msg: document.getElementById('statusMessage'),
    swatches: document.querySelectorAll('.ph-swatch')
};

let currentServerSkin = null;

const syncSwatches = function () {
    const val = elements.colorInput.value.toLowerCase();
    elements.swatches.forEach((btn) => {
        btn.classList.toggle('is-selected', (btn.dataset.color || '').toLowerCase() === val);
    });
};

const renderPreview = function () {
    const color = elements.colorInput.value;
    elements.preview.style.backgroundColor = color;
    elements.preview.style.boxShadow = `0 0 28px ${color}66`;
    syncSwatches();

    if (elements.skinInput.files && elements.skinInput.files[0]) {
        const reader = new FileReader();
        reader.onload = function (e) {
            elements.preview.style.backgroundImage = `url('${e.target.result}')`;
            elements.preview.classList.add('has-skin');
        };
        reader.readAsDataURL(elements.skinInput.files[0]);
    } else if (currentServerSkin) {
        elements.preview.style.backgroundImage = `url('${currentServerSkin}')`;
        elements.preview.classList.add('has-skin');
    } else {
        elements.preview.style.backgroundImage = 'none';
        elements.preview.classList.remove('has-skin');
    }
};

elements.swatches.forEach((btn) => {
    btn.addEventListener('click', () => {
        elements.colorInput.value = btn.dataset.color;
        renderPreview();
    });
});

elements.colorInput.addEventListener('input', renderPreview);
elements.skinInput.addEventListener('change', renderPreview);

elements.clearBtn.addEventListener('click', function () {
    deleteCharacter(token, function (err) {
        if (err) {
            elements.msg.textContent = 'Reset failed.';
            return;
        }
        elements.skinInput.value = '';
        elements.colorInput.value = '#0d6efd';
        currentServerSkin = null;
        renderPreview();
        elements.msg.textContent = 'Suit configuration reset to default.';
        setTimeout(function () { elements.msg.textContent = ''; }, 2500);
    });
});

fetchCharacter(token, function (err, data) {
    if (err) {
        console.error(err);
        return;
    }
    if (data && data.player_color) elements.colorInput.value = data.player_color;
    if (data && data.skin_image_url) currentServerSkin = data.skin_image_url;
    renderPreview();
});

elements.saveBtn.addEventListener('click', function () {
    const formData = new FormData();
    formData.append('player_color', elements.colorInput.value);

    if (elements.skinInput.files.length > 0) {
        formData.append('skin_image', elements.skinInput.files[0]);
    }

    elements.saveBtn.disabled = true;
    elements.saveBtn.textContent = 'Saving...';

    updateCharacter(formData, token, function (err, data) {
        elements.saveBtn.disabled = false;
        elements.saveBtn.textContent = 'Save Suit Configuration';

        if (err) {
            elements.msg.textContent = 'Error: ' + err.message;
            return;
        }

        if (data && data.message) {
            elements.msg.textContent = 'Suit updated successfully.';
            setTimeout(function () { elements.msg.textContent = ''; }, 2500);
            if (data.skin_url) {
                currentServerSkin = data.skin_url;
                elements.preview.style.backgroundImage = `url('${data.skin_url}')`;
                elements.preview.classList.add('has-skin');
            }
        } else {
            elements.msg.textContent = 'Update failed.';
        }
    });
});
