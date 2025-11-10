document.addEventListener('DOMContentLoaded', function() {
    const loginForm = document.getElementById('loginForm');
    const messageDiv = document.getElementById('message');
    
    // Verificar se já está logado
    //if (localStorage.getItem('userToken')) {
    //    window.location.href = 'dashboard.html';
    //}
    
    loginForm.addEventListener('submit', async function(e) {
        e.preventDefault();
        
        const username = document.getElementById('username').value;
        const password = document.getElementById('password').value;
        
        try {
            const result = await ApiService.login(username, password);
            
            if (result.success) {
                // Login bem-sucedido
                localStorage.setItem('userToken', result.token);
                localStorage.setItem('userName', result.user.name);
                localStorage.setItem('userRole', result.user.role);
                localStorage.setItem('username', result.user.username);
                
                showMessage('Login realizado com sucesso! Redirecionando...', 'success');
                
                setTimeout(() => {
                    window.location.href = 'dashboard.html';
                }, 1000);
            } else {
                showMessage(result.message || 'Usuário ou senha incorretos!', 'error');
            }
        } catch (error) {
            console.error('Erro no login:', error);
            showMessage('Erro ao conectar com o servidor. Verifique se o backend está rodando.', 'error');
        }
    });
    
    function showMessage(text, type) {
        messageDiv.textContent = text;
        messageDiv.className = `message ${type}`;
        
        // Auto-esconder mensagens de sucesso
        if (type === 'success') {
            setTimeout(() => {
                messageDiv.style.display = 'none';
            }, 3000);
        }
    }
});