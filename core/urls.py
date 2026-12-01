from . import aim_accounts
from django.urls import path
from django.views.generic import RedirectView

from . import views

app_name = "core"

urlpatterns = [
    path("aim/cuenta/", aim_accounts.account, name="aim_account"),
    path("aim/registro/", aim_accounts.register, name="aim_register"),
    path("aim/login/", aim_accounts.signin, name="aim_login"),
    path("aim/logout/", aim_accounts.signout, name="aim_logout"),
    path("api/entrenamientos/", views.training_save, name="training_save"),
    path("mi-progreso/", views.training_history, name="training_history"),
    path(
        "favicon.ico",
        RedirectView.as_view(url="/static/img/favicon.svg", permanent=True),
        name="favicon",
    ),
    path("", views.home, name="home"),
    path("fuentes/", views.fuentes, name="fuentes"),
    path("privacidad/", views.privacidad, name="privacidad"),
    path("terminos/", views.terminos, name="terminos"),
    path("aviso-legal/", views.aviso_legal, name="aviso_legal"),
    path("guias/", views.guias, name="guias"),
    path("guias/agentes/<slug:slug>/", views.guia_agente, name="guia_agente"),
    path("guias/mapas/<slug:slug>/", views.guia_mapa, name="guia_mapa"),

    # RUTA DE COMBINACIONES
    path("combinaciones/", views.composiciones, name="composiciones"),

    path("rangos/", views.rangos, name="rangos"),
    path("estadisticas/", views.estadisticas, name="estadisticas"),

    # RUTA DEL BUSCADOR

    # RUTA DEL TRACKER

    path("aim-trainer/", views.aim_trainer, name="aim_trainer"),
    path("practicas/", views.practices, name="practices"),
    path("salud/", views.salud, name="salud"),
]
