import { Component } from '@angular/core';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { AuthService } from '../auth';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, CommonModule, RouterModule],
  templateUrl: './login.html',
  styleUrl: './login.css',
})
export class LoginComponent {
  loginForm: FormGroup;
  errorMessage: string = '';

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private router: Router
  ) {
    this.loginForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required]]
    });
  }

  onSubmit() {
    if (this.loginForm.valid) {
      this.errorMessage = '';
      
      console.log('Iniciando login...');
      
      // Obtener CSRF token primero
      this.authService.getCsrfToken().subscribe({
        next: (tokenResponse: any) => {
          console.log('Token CSRF obtenido para login:', tokenResponse);
          
          // Guardar el token
          if (tokenResponse && tokenResponse.csrfToken) {
            this.authService.setCsrfToken(tokenResponse.csrfToken);
            console.log('Token guardado, procediendo con login');
            
            // Ahora hacer login
            this.performLogin();
          } else {
            console.error('Respuesta de token inválida:', tokenResponse);
            this.errorMessage = 'Error al obtener token de seguridad';
          }
        },
        error: (error: any) => {
          console.error('Error obteniendo CSRF token para login:', error);
          this.errorMessage = 'Error al obtener token de seguridad';
        }
      });
    }
  }

  private performLogin() {
    // Ahora hacer login
    const { email, password } = this.loginForm.value;
    this.authService.login(email, password).subscribe({
      next: (response: any) => {
        console.log('Respuesta de login:', response);
        if (response.success) {
          // Login exitoso
          localStorage.setItem('user', JSON.stringify(response.user));
          this.errorMessage = ''; // Limpiar mensaje de error
          alert('Login exitoso'); // Mostrar mensaje de éxito
          this.router.navigate(['/welcome']);
        } else {
          // Si hay sesión activa, intentar logout y login de nuevo
          if (response.message === 'Ya tienes una sesión activa') {
            console.log('Sesión activa detectada, intentando logout automático');
            this.authService.logout().subscribe({
              next: () => {
                console.log('Sesión cerrada, reintentando login');
                // Reintentar login después de logout
                this.authService.getCsrfToken().subscribe({
                  next: () => {
                    this.authService.login(email, password).subscribe({
                      next: (retryResponse: any) => {
                        if (retryResponse.success) {
                          localStorage.setItem('user', JSON.stringify(retryResponse.user));
                          this.errorMessage = '';
                          alert('Login exitoso');
                          this.router.navigate(['/welcome']);
                        } else {
                          this.errorMessage = retryResponse.message || 'Error en el login';
                        }
                      },
                      error: (retryError: any) => {
                        this.errorMessage = retryError.error?.message || 'Error en el login';
                      }
                    });
                  }
                });
              },
              error: () => {
                this.errorMessage = 'Error al cerrar sesión activa. Intenta refrescar la página.';
              }
            });
          } else {
            this.errorMessage = response.message || 'Error en el login';
          }
        }
      },
      error: (error: any) => {
        console.error('Error en login:', error);
        this.errorMessage = error.error?.message || 'Error en el login';
      }
    });
  }
}
