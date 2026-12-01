import uuid
from django.test import TestCase
from django.contrib.auth.models import User
from .models import TrainingResult

class AimAccountsTests(TestCase):
    def test_register_login_duplicates_and_typo(self):
        response=self.client.post('/aim/registro/', {'username':'PlayerOne','password1':'Unique-pass-92847!','password2':'Unique-pass-92847!'})
        self.assertEqual(response.status_code,302)
        self.assertTrue(User.objects.get(username='playerone').check_password('Unique-pass-92847!'))
        self.client.post('/aim/logout/')
        self.client.post('/aim/registro/', {'username':'PLAYERONE','password1':'Unique-pass-92847!','password2':'Unique-pass-92847!'})
        self.assertEqual(User.objects.count(),1)
        response=self.client.post('/aim/login/',{'username':'playeron','password':'Unique-pass-92847!'})
        self.assertContains(response,'no está registrado')
        self.assertEqual(User.objects.count(),1)
        self.assertNotIn('_auth_user_id',self.client.session)
        self.client.post('/aim/login/',{'username':'playerone','password':'wrong'})
        self.assertNotIn('_auth_user_id',self.client.session)

    def test_score_ownership_and_history(self):
        a=User.objects.create_user('alice',password='valid-pass-918!')
        b=User.objects.create_user('bob',password='valid-pass-918!')
        data=dict(session_id=str(uuid.uuid4()),account_id=a.pk,player='bob',mode='static',arena='range',weapon='vandal',shots=10,hits=5,kills=2,headshots=1,duration=60)
        self.assertEqual(self.client.post('/api/entrenamientos/',data,content_type='application/json').status_code,401)
        self.client.force_login(a)
        self.assertEqual(self.client.post('/api/entrenamientos/',data,content_type='application/json').status_code,201)
        self.assertEqual(self.client.post('/api/entrenamientos/',data,content_type='application/json').status_code,200)
        self.assertEqual(TrainingResult.objects.get().user,a)
        self.assertEqual(TrainingResult.objects.get().player,'alice')
        self.client.force_login(b)
        self.assertEqual(self.client.post('/api/entrenamientos/',data,content_type='application/json').status_code,403)
        self.assertEqual(len(self.client.get('/mi-progreso/?player=alice').context['results']),0)
        self.assertEqual(self.client.get('/aim-trainer/').status_code,200)
        self.assertEqual(self.client.get('/').status_code,200)
        self.assertEqual(self.client.get('/notas/').status_code,404)
        self.assertEqual(self.client.get('/player/buscar/').status_code,404)

    def test_account_password_and_deletion(self):
        user=User.objects.create_user('accounttest',password='Initial-pass-918!')
        self.client.force_login(user)
        self.assertEqual(self.client.get('/aim/cuenta/').status_code,200)
        response=self.client.post('/aim/cuenta/',{'old_password':'Initial-pass-918!','new_password1':'Changed-pass-827!','new_password2':'Changed-pass-827!'})
        self.assertEqual(response.status_code,302)
        user.refresh_from_db()
        self.assertTrue(user.check_password('Changed-pass-827!'))
        self.client.post('/aim/cuenta/',{'action':'delete','current_password':'wrong','confirm_delete':'yes'})
        self.assertTrue(User.objects.filter(pk=user.pk).exists())
        self.client.post('/aim/cuenta/',{'action':'delete','current_password':'Changed-pass-827!','confirm_delete':'yes'})
        self.assertFalse(User.objects.filter(pk=user.pk).exists())
