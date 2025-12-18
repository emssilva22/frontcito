import { Component } from '@angular/core';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { AuthService } from '../auth';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-register',
  imports: [ReactiveFormsModule, CommonModule, RouterModule],
  templateUrl: './register.html',
  styleUrl: './register.css',
})
export class RegisterComponent {
  registerForm: FormGroup;
  errorMessage: string = '';
  successMessage: string = '';

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private router: Router
  ) {
    this.registerForm = this.fb.group({
      nombre: ['', [Validators.required]],
      email: ['', [Validators.required, Validators.email]],
      contraseña: ['', [Validators.required, Validators.minLength(6)]]
    });
  }

  onSubmit() {
    if (this.registerForm.valid) {
      this.errorMessage = '';
      this.successMessage = '';
      
      console.log('Iniciando registro...');
      
      // Obtener CSRF token primero
      this.authService.getCsrfToken().subscribe({
        next: (tokenResponse: any) => {
          console.log('Token CSRF obtenido:', tokenResponse);
          
          // Guardar el token
          if (tokenResponse && tokenResponse.csrfToken) {
            this.authService.setCsrfToken(tokenResponse.csrfToken);
            console.log('Token guardado, procediendo con registro');
            
            // Ahora hacer register
            this.performRegistration();
          } else {
            console.error('Respuesta de token inválida:', tokenResponse);
            this.errorMessage = 'Error al obtener token de seguridad';
          }
        },
        error: (error: any) => {
          console.error('Error obteniendo CSRF token:', error);
          this.errorMessage = 'Error al obtener token de seguridad';
        }
      });
    }
  }

  private performRegistration() {
    // Ahora hacer register
    const { nombre, email, contraseña } = this.registerForm.value;
    this.authService.register(nombre, email, contraseña).subscribe({
      next: (response: any) => {
        console.log('Respuesta de registro:', response);
        if (response.success) {
          this.successMessage = 'Registro exitoso. Redirigiendo al login...';
          this.errorMessage = ''; // Limpiar error
          // Después del registro exitoso, hacer logout para cerrar la sesión automática
          this.authService.logout().subscribe({
            next: (logoutResponse) => {
              console.log('Sesión cerrada después del registro:', logoutResponse);
              // Limpiar cualquier dato local de sesión
              localStorage.removeItem('user');
              setTimeout(() => {
                this.router.navigate(['/login']);
              }, 2000); // Esperar 2 segundos para mostrar el mensaje
            },
            error: (logoutError) => {
              console.log('Error al cerrar sesión, pero registro exitoso:', logoutError);
              // Aun así limpiar datos locales
              localStorage.removeItem('user');
              setTimeout(() => {
                this.router.navigate(['/login']);
              }, 2000);
            }
          });
        } else {
          this.errorMessage = response.message || 'Error en el registro';
          this.successMessage = '';
        }
      },
      error: (error: any) => {
        console.error('Error en registro:', error);
        
        // Verificar si es error de sesión activa
        if (error.status === 409 && error.error?.message === 'Ya tienes una sesión activa') {
          console.log('Sesión activa detectada durante registro (error 409), intentando logout automático');
          this.authService.logout().subscribe({
            next: () => {
              console.log('Sesión cerrada, reintentando registro');
              // Reintentar registro después de logout
              this.authService.getCsrfToken().subscribe({
                next: (retryTokenResponse: any) => {
                  if (retryTokenResponse && retryTokenResponse.csrfToken) {
                    this.authService.setCsrfToken(retryTokenResponse.csrfToken);
                    this.performRegistration();
                  } else {
                    this.errorMessage = 'Error al obtener token de seguridad después del logout';
                  }
                },
                error: () => {
                  this.errorMessage = 'Error al obtener token de seguridad después del logout';
                }
              });
            },
            error: () => {
              this.errorMessage = 'Error al cerrar sesión activa. Intenta refrescar la página.';
            }
          });
        } else {
          this.errorMessage = error.error?.message || 'Error en el registro';
        }
        
        this.successMessage = '';
      }
    });
  }
}
