import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private apiUrl = 'http://localhost:2000/auth'; // Ajustar según el puerto del backend
  private csrfToken: string = '';

  constructor(private http: HttpClient) {}

  getCsrfToken(): Observable<any> {
    console.log('Obteniendo CSRF token...');
    return this.http.get('http://localhost:2000/api/csrf-token', { withCredentials: true });
  }

  login(email: string, password: string): Observable<any> {
    if (!this.csrfToken) {
      console.warn('No hay token CSRF disponible para login');
    }
    console.log('Login - CSRF Token:', this.csrfToken);
    const headers: any = {};
    if (this.csrfToken) {
      headers['X-CSRF-Token'] = this.csrfToken;
    }
    return this.http.post(`${this.apiUrl}/login`, { email, contraseña: password }, { headers, withCredentials: true });
  }

  register(nombre: string, email: string, contraseña: string): Observable<any> {
    if (!this.csrfToken) {
      console.warn('No hay token CSRF disponible para registro');
    }
    console.log('Register - CSRF Token:', this.csrfToken);
    const headers: any = {};
    if (this.csrfToken) {
      headers['X-CSRF-Token'] = this.csrfToken;
    }
    return this.http.post(`${this.apiUrl}/register`, { nombre, email, contraseña }, { headers, withCredentials: true });
  }

  logout(): Observable<any> {
    console.log('Logout - CSRF Token:', this.csrfToken);
    // Logout no requiere CSRF token según el backend (usa isLoggedIn)
    return this.http.post(`${this.apiUrl}/logout`, {}, { withCredentials: true });
  }

  setCsrfToken(token: string) {
    if (token && typeof token === 'string' && token.trim().length > 0) {
      this.csrfToken = token.trim();
      console.log('CSRF Token guardado correctamente:', this.csrfToken);
    } else {
      console.warn('Token CSRF inválido o vacío:', token);
      this.csrfToken = '';
    }
  }

  hasCsrfToken(): boolean {
    return !!(this.csrfToken && this.csrfToken.trim().length > 0);
  }

  clearCsrfToken() {
    this.csrfToken = '';
    console.log('CSRF Token limpiado');
  }
}
