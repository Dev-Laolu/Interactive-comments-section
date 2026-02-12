let data = null;
let currentUser = null;

// DOM Elements
const commentsContainer = document.getElementById('comments-container');
const newCommentFormContainer = document.getElementById('new-comment-form-container');
const modalOverlay = document.getElementById('modal-overlay');
const confirmDeleteBtn = document.getElementById('confirm-delete');
const cancelDeleteBtn = document.getElementById('cancel-delete');

let commentToDelete = null;

// Initialize App
async function init() {
    const savedData = localStorage.getItem('interactive_comments_data');
    if (savedData) {
        data = JSON.parse(savedData);
    } else {
        const response = await fetch('data.json');
        data = await response.json();
        saveToLocalStorage();
    }
    currentUser = data.currentUser;
    renderComments();
    renderNewCommentForm();
}

function saveToLocalStorage() {
    localStorage.setItem('interactive_comments_data', JSON.stringify(data));
}

function renderComments() {
    commentsContainer.innerHTML = '';
    // Sort comments by score descending
    const sortedComments = [...data.comments].sort((a, b) => b.score - a.score);
    
    sortedComments.forEach(comment => {
        const commentEl = createCommentElement(comment);
        commentsContainer.appendChild(commentEl);
        
        if (comment.replies && comment.replies.length > 0) {
            const repliesContainer = document.createElement('div');
            repliesContainer.className = 'replies-container';
            comment.replies.forEach(reply => {
                repliesContainer.appendChild(createCommentElement(reply, comment.id));
            });
            commentsContainer.appendChild(repliesContainer);
        }
    });
}

function createCommentElement(comment, parentId = null) {
    const isCurrentUser = comment.user.username === currentUser.username;
    
    const div = document.createElement('div');
    div.className = 'comment-card';
    div.dataset.id = comment.id;
    if (parentId) div.dataset.parentId = parentId;

    div.innerHTML = `
        <div class="comment-actions-mobile">
            <div class="vote-control">
                <button class="btn-vote-plus" onclick="updateVote(${comment.id}, 1, ${parentId})">
                    <img src="./images/icon-plus.svg" alt="plus">
                </button>
                <div class="score">${comment.score}</div>
                <button class="btn-vote-minus" onclick="updateVote(${comment.id}, -1, ${parentId})">
                    <img src="./images/icon-minus.svg" alt="minus">
                </button>
            </div>
            <div class="comment-actions">
                ${isCurrentUser ? `
                    <button class="btn-action btn-delete" onclick="showDeleteModal(${comment.id}, ${parentId})">
                        <img src="./images/icon-delete.svg" alt="delete"> Delete
                    </button>
                    <button class="btn-action btn-edit" onclick="toggleEdit(${comment.id})">
                        <img src="./images/icon-edit.svg" alt="edit"> Edit
                    </button>
                ` : `
                    <button class="btn-action btn-reply" onclick="showReplyForm(${comment.id}, '${comment.user.username}', ${parentId || comment.id})">
                        <img src="./images/icon-reply.svg" alt="reply"> Reply
                    </button>
                `}
            </div>
        </div>
        <div class="comment-content-wrapper">
            <div class="comment-header">
                <img src="${comment.user.image.png}" alt="${comment.user.username}" class="comment-author-img">
                <span class="comment-author-name">${comment.user.username}</span>
                ${isCurrentUser ? '<span class="current-user-tag">you</span>' : ''}
                <span class="comment-date">${comment.createdAt}</span>
                <div class="comment-actions">
                    ${isCurrentUser ? `
                        <button class="btn-action btn-delete" onclick="showDeleteModal(${comment.id}, ${parentId})">
                            <img src="./images/icon-delete.svg" alt="delete"> Delete
                        </button>
                        <button class="btn-action btn-edit" onclick="toggleEdit(${comment.id})">
                            <img src="./images/icon-edit.svg" alt="edit"> Edit
                        </button>
                    ` : `
                        <button class="btn-action btn-reply" onclick="showReplyForm(${comment.id}, '${comment.user.username}', ${parentId || comment.id})">
                            <img src="./images/icon-reply.svg" alt="reply"> Reply
                        </button>
                    `}
                </div>
            </div>
            <div class="comment-body" id="comment-body-${comment.id}">
                ${comment.replyingTo ? `<span class="reply-to">@${comment.replyingTo}</span>` : ''}
                ${comment.content}
            </div>
        </div>
    `;
    return div;
}

function renderNewCommentForm() {
    newCommentFormContainer.innerHTML = '';
    const div = document.createElement('div');
    div.className = 'new-comment-card';
    div.innerHTML = `
        <img src="${currentUser.image.png}" alt="${currentUser.username}" class="comment-author-img">
        <textarea class="new-comment-textarea" placeholder="Add a comment..."></textarea>
        <button class="btn-send" onclick="addComment()">SEND</button>
    `;
    newCommentFormContainer.appendChild(div);
}

// Actions
window.addComment = () => {
    const textarea = document.querySelector('.new-comment-textarea');
    const content = textarea.value.trim();
    if (!content) return;

    const newComment = {
        id: Date.now(),
        content: content,
        createdAt: 'just now',
        score: 0,
        user: currentUser,
        replies: []
    };

    data.comments.push(newComment);
    saveToLocalStorage();
    renderComments();
    textarea.value = '';
};

window.showReplyForm = (id, username, parentId) => {
    // Remove existing reply forms
    const existingReplyForms = document.querySelectorAll('.reply-form-container');
    existingReplyForms.forEach(form => form.remove());

    const commentCard = document.querySelector(`.comment-card[data-id="${id}"]`);
    const replyForm = document.createElement('div');
    replyForm.className = 'new-comment-card reply-form-container';
    replyForm.style.marginTop = '1rem';
    replyForm.innerHTML = `
        <img src="${currentUser.image.png}" alt="${currentUser.username}" class="comment-author-img">
        <textarea class="new-comment-textarea" id="reply-textarea-${id}">@${username} </textarea>
        <button class="btn-send" onclick="addReply(${parentId}, ${id}, '${username}')">REPLY</button>
    `;
    
    commentCard.after(replyForm);
};

window.addReply = (parentId, replyToId, username) => {
    const textarea = document.getElementById(`reply-textarea-${replyToId}`);
    let content = textarea.value.trim();
    
    // Remove @username from content
    content = content.replace(`@${username}`, '').trim();
    if (!content) return;

    const newReply = {
        id: Date.now(),
        content: content,
        createdAt: 'just now',
        score: 0,
        replyingTo: username,
        user: currentUser
    };

    const parentComment = data.comments.find(c => c.id === parentId);
    if (parentComment) {
        parentComment.replies.push(newReply);
        saveToLocalStorage();
        renderComments();
    }
};

window.updateVote = (id, change, parentId) => {
    let comment;
    if (parentId) {
        const parent = data.comments.find(c => c.id === parentId);
        comment = parent.replies.find(r => r.id === id);
    } else {
        comment = data.comments.find(c => c.id === id);
    }

    if (comment) {
        comment.score += change;
        if (comment.score < 0) comment.score = 0;
        saveToLocalStorage();
        renderComments();
    }
};

window.showDeleteModal = (id, parentId) => {
    commentToDelete = { id, parentId };
    modalOverlay.classList.remove('hidden');
};

cancelDeleteBtn.addEventListener('click', () => {
    modalOverlay.classList.add('hidden');
    commentToDelete = null;
});

confirmDeleteBtn.addEventListener('click', () => {
    if (commentToDelete) {
        if (commentToDelete.parentId) {
            const parent = data.comments.find(c => c.id === commentToDelete.parentId);
            parent.replies = parent.replies.filter(r => r.id !== commentToDelete.id);
        } else {
            data.comments = data.comments.filter(c => c.id !== commentToDelete.id);
        }
        saveToLocalStorage();
        renderComments();
    }
    modalOverlay.classList.add('hidden');
    commentToDelete = null;
});

window.toggleEdit = (id) => {
    const bodyEl = document.getElementById(`comment-body-${id}`);
    const currentContent = bodyEl.innerText.replace(/^@\w+ /, '');
    const isReply = bodyEl.querySelector('.reply-to') !== null;
    const replyTo = isReply ? bodyEl.querySelector('.reply-to').innerText.replace('@', '') : null;

    bodyEl.innerHTML = `
        <textarea class="edit-textarea">${currentContent}</textarea>
        <button class="btn-send btn-update" onclick="updateComment(${id}, '${replyTo}')">UPDATE</button>
    `;
};

window.updateComment = (id, replyTo) => {
    const bodyEl = document.getElementById(`comment-body-${id}`);
    const newContent = bodyEl.querySelector('.edit-textarea').value.trim();
    if (!newContent) return;

    // Search in comments and replies
    let commentFound = false;
    data.comments.forEach(comment => {
        if (comment.id === id) {
            comment.content = newContent;
            commentFound = true;
        } else if (comment.replies) {
            comment.replies.forEach(reply => {
                if (reply.id === id) {
                    reply.content = newContent;
                    commentFound = true;
                }
            });
        }
    });

    if (commentFound) {
        saveToLocalStorage();
        renderComments();
    }
};

init();
