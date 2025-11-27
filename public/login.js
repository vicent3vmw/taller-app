document.addEventListener('DOMContentLoaded', () => {
    const authForm = document.getElementById('authForm');
    const toggleBtn = document.getElementById('toggleBtn');
    const toggleText = document.getElementById('toggleText');
    const workshopGroup = document.getElementById('workshopGroup');
    const submitBtn = document.getElementById('submitBtn');
    const errorMessage = document.getElementById('errorMessage');
    const loginHeader = document.querySelector('.login-header h1');

    let isLogin = true;

    // Check if already logged in
    fetch('/api/auth/me')
        .then(res => {
            if (res.ok) window.location.href = '/';
        });

    toggleBtn.addEventListener('click', () => {
        isLogin = !isLogin;
        if (isLogin) {
            loginHeader.textContent = 'Iniciar Sesión';
            submitBtn.textContent = 'Iniciar Sesión';
            toggleText.textContent = '¿No tienes cuenta?';
            toggleBtn.textContent = 'Regístrate aquí';
            workshopGroup.style.display = 'none';
            document.getElementById('workshop_name').required = false;
        } else {
            loginHeader.textContent = 'Registrarse';
            submitBtn.textContent = 'Registrarse';
            toggleText.textContent = '¿Ya tienes cuenta?';
            toggleBtn.textContent = 'Inicia sesión aquí';
            workshopGroup.style.display = 'block';
            document.getElementById('workshop_name').required = true;
        }
        errorMessage.style.display = 'none';
    });

    authForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const formData = new FormData(authForm);
        const data = Object.fromEntries(formData.entries());

        const endpoint = isLogin ? '/api/auth/login' : '/api/auth/register';

        try {
            const response = await fetch(endpoint, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data)
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.error || 'Error de autenticación');
            }

            window.location.href = '/';

        } catch (error) {
            errorMessage.textContent = error.message;
            errorMessage.style.display = 'block';
        }
    });
});
