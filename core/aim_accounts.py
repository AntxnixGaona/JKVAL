"""Password-based accounts exclusively for Aim Trainer."""
from django import forms
from django.contrib.auth import authenticate, login, logout, update_session_auth_hash
from django.contrib.auth.models import User
from django.contrib.auth.forms import UserCreationForm, PasswordChangeForm
from django.contrib.auth.decorators import login_required
from django.db import IntegrityError, transaction
from django.shortcuts import render, redirect
from django.views.decorators.http import require_http_methods, require_POST
from .services import request_limits

class Registration(UserCreationForm):
    username = forms.RegexField(regex=r'^[a-zA-Z0-9_]{3,40}$', max_length=40, label='Usuario', help_text='De 3 a 40 letras, números o guion bajo. No distingue mayúsculas.')
    class Meta:
        model = User
        fields = ('username',)
    def clean_username(self):
        value = self.cleaned_data['username'].lower()
        if User.objects.filter(username__iexact=value).exists():
            raise forms.ValidationError('Este usuario ya está registrado. Inicia sesión.')
        return value

class Signin(forms.Form):
    username = forms.CharField(label='Usuario', max_length=40, widget=forms.TextInput(attrs={'autocomplete':'username'}))
    password = forms.CharField(label='Contraseña', widget=forms.PasswordInput(attrs={'autocomplete':'current-password'}))


def page(request, form, title, error=''):
    return render(request, 'core/aim_account.html', {'form':form, 'page_title':title, 'error':error})

@require_http_methods(['GET','POST'])
def register(request):
    form = Registration(request.POST or None)
    if request.method == 'POST':
        try:
            request_limits.check_notes_login(request)
        except request_limits.RateLimitExceeded:
            return page(request, form, 'Crear cuenta', 'Demasiados intentos. Espera un minuto.')
        if form.is_valid():
            try:
                with transaction.atomic():
                    user = form.save()
            except IntegrityError:
                form.add_error('username', 'Este usuario ya está registrado.')
            else:
                login(request, user)
                return redirect('core:aim_trainer')
    return page(request, form, 'Crear cuenta')

@require_http_methods(['GET','POST'])
def signin(request):
    form = Signin(request.POST or None)
    if request.method == 'POST':
        try:
            request_limits.check_notes_login(request)
        except request_limits.RateLimitExceeded:
            return page(request, form, 'Iniciar sesión', 'Demasiados intentos. Espera un minuto.')
        if form.is_valid():
            name = form.cleaned_data['username'].strip().lower()
            user = authenticate(request, username=name, password=form.cleaned_data['password'])
            if user:
                login(request,user)
                return redirect('core:aim_trainer')
            form.add_error(None, 'Este usuario no está registrado.' if not User.objects.filter(username=name).exists() else 'La contraseña no es correcta.')
    return page(request, form, 'Iniciar sesión')

@require_POST
def signout(request):
    logout(request)
    return redirect('core:aim_login')

@login_required(login_url='core:aim_login')
@require_http_methods(['GET','POST'])
def account(request):
    form = PasswordChangeForm(request.user, request.POST or None)
    error = ''
    if request.method == 'POST':
        try:
            request_limits.check_account(request)
        except request_limits.RateLimitExceeded:
            return page(request, form, 'Mi cuenta', 'Demasiados intentos. Espera un minuto.')
        if request.POST.get('action') == 'delete':
            if request.user.check_password(request.POST.get('current_password', '')) and request.POST.get('confirm_delete') == 'yes':
                user = request.user
                logout(request)
                user.delete()
                return redirect('core:aim_register')
            error = 'Confirma la eliminación y escribe tu contraseña actual.'
        elif form.is_valid():
            user = form.save()
            update_session_auth_hash(request,user)
            return redirect('core:aim_trainer')
    return page(request, form, 'Mi cuenta', error)
