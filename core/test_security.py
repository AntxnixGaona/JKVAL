"""Regressions for externally supplied input and account isolation."""
import json
import uuid
from unittest.mock import patch
from django.test import TestCase, Client
from django.contrib.auth.models import User
from django.core.files.uploadedfile import SimpleUploadedFile
from .models import TrainingResult, PracticeSession
from .services import request_limits

class SecurityTests(TestCase):
    def setUp(self):
        request_limits.reset_limits()
        self.user = User.objects.create_user('securitytest',password='Only-test-936!')
    def tearDown(self):
        request_limits.reset_limits()
    def payload(self):
        return dict(account_id=self.user.pk,session_id=str(uuid.uuid4()),mode='static',arena='range',weapon='vandal',shots=10,hits=5,kills=2,headshots=1,duration=60)
    def test_sql_injection_cannot_authenticate(self):
        for username in ["' OR 1=1 --", "securitytest'--", "'; DROP TABLE auth_user;--"]:
            r=self.client.post('/aim/login/',dict(username=username,password='incorrect'))
            self.assertEqual(r.status_code,200)
            self.assertNotIn('_auth_user_id',self.client.session)
        self.assertEqual(User.objects.count(),1)
    def test_stored_xss_and_ssti_render_as_data(self):
        payload='<svg onload=alert(1)>{{7*7}}'
        self.client.post('/practicas/',dict(player=payload,exercise='precision',hits=1,attempts=2))
        r=self.client.get('/practicas/')
        self.assertContains(r,'&lt;svg onload=alert(1)&gt;{{7*7}}')
        self.assertNotContains(r,'<svg onload=alert(1)>')
    def test_reflected_xss_escaped(self):
        r=self.client.post('/aim/login/',dict(username='<script>alert(1)</script>',password='wrong'))
        self.assertNotContains(r,'<script>alert(1)</script>')
        self.assertContains(r,'&lt;script&gt;')
    def test_ssrf_inputs_never_make_outbound_requests(self):
        with patch('requests.sessions.Session.request',side_effect=AssertionError('Outbound request')):
            for url in ['http://127.0.0.1/','http://169.254.169.254/latest/meta-data/']:
                self.assertEqual(self.client.get('/',{'url':url,'map':url}).status_code,200)
                self.assertEqual(self.client.get('/player/buscar/',{'url':url}).status_code,404)
    def test_file_is_not_persisted(self):
        upload=SimpleUploadedFile('payload.html',b'<script>alert(1)</script>',content_type='text/html')
        r=self.client.post('/practicas/',dict(player='tester',exercise='precision',hits=1,attempts=2,file=upload))
        self.assertEqual(r.status_code,302)
        self.assertEqual(PracticeSession.objects.count(),1)
        self.assertFalse(any(f.get_internal_type() in ('FileField','ImageField') for f in PracticeSession._meta.fields))
    def test_unsigned_jwt_cannot_replace_session(self):
        token='eyJhbGciOiJub25lIn0.eyJzdWIiOiIxIn0.'
        r=self.client.post('/api/entrenamientos/',self.payload(),content_type='application/json',HTTP_AUTHORIZATION='Bearer '+token)
        self.assertEqual(r.status_code,401)
        self.client.cookies['sessionid']=token
        self.assertEqual(self.client.get('/mi-progreso/').status_code,302)
    def test_bad_json_and_extreme_numbers(self):
        self.client.force_login(self.user)
        for payload in [[],None,{},dict(self.payload(),duration=10**400),dict(self.payload(),duration=True),dict(self.payload(),duration=float('inf'))]:
            r=self.client.post('/api/entrenamientos/',json.dumps(payload),content_type='application/json')
            self.assertEqual(r.status_code,400)
    def test_idor_existing_uuid_cannot_be_reclaimed(self):
        other=User.objects.create_user('otheruser')
        data=self.payload()
        self.client.force_login(self.user)
        self.client.post('/api/entrenamientos/',data,content_type='application/json')
        self.client.force_login(other)
        data['account_id']=other.pk
        self.assertEqual(self.client.post('/api/entrenamientos/',data,content_type='application/json').status_code,403)
        self.assertEqual(TrainingResult.objects.get().user_id,self.user.pk)
    def test_account_attempts_are_limited(self):
        self.client.force_login(self.user)
        for _ in range(10):
            self.client.post('/aim/cuenta/',dict(action='delete',confirm_delete='yes',current_password='wrong'))
        r=self.client.post('/aim/cuenta/',dict(action='delete',confirm_delete='yes',current_password='Only-test-936!'))
        self.assertContains(r,'Demasiados intentos')
        self.assertTrue(User.objects.filter(pk=self.user.pk).exists())
    def test_registration_database_race_handled(self):
        from django.db import IntegrityError
        with patch('core.aim_accounts.Registration.save',side_effect=IntegrityError('concurrent duplicate')):
            r=self.client.post('/aim/registro/',dict(username='newuser',password1='Only-test-936!',password2='Only-test-936!'))
        self.assertContains(r,'ya está registrado')
        self.assertNotIn('_auth_user_id',self.client.session)
    def test_csrf_required_for_account_mutations(self):
        c=Client(enforce_csrf_checks=True)
        c.force_login(self.user)
        for path in ['/aim/cuenta/','/aim/logout/','/aim/registro/','/aim/login/']:
            self.assertEqual(c.post(path,{}).status_code,403)

class RedisConcurrencyTests(TestCase):
    def test_atomic_counter_expires_and_limits_concurrent_requests(self):
        import importlib.util
        import shutil
        import subprocess
        import tempfile
        import time
        from concurrent.futures import ThreadPoolExecutor
        from pathlib import Path
        from django.test import override_settings
        from django.core.cache import caches
        if not shutil.which('redis-server') or not importlib.util.find_spec('redis'):
            self.skipTest('Requires local redis-server and production redis dependency')
        import redis
        with tempfile.TemporaryDirectory(prefix='jkval-redis-') as folder:
            socket = str(Path(folder) / 'redis.sock')
            proc = subprocess.Popen(['redis-server','--port','0','--unixsocket',socket,'--save','','--appendonly','no'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
            try:
                client = redis.Redis(unix_socket_path=socket)
                for _ in range(100):
                    try:
                        if client.ping(): break
                    except redis.ConnectionError:
                        time.sleep(.02)
                with override_settings(CACHES={'default':{'BACKEND':'django.core.cache.backends.redis.RedisCache','LOCATION':'unix://'+socket}}):
                    def attempt(_):
                        try:
                            request_limits._check('concurrency',10,60,128)
                            return True
                        except request_limits.RateLimitExceeded:
                            return False
                    with ThreadPoolExecutor(max_workers=16) as pool:
                        results = list(pool.map(attempt,range(100)))
                    self.assertEqual(sum(results),10)
                    key=caches['default'].make_key('rl:w:concurrency')
                    self.assertGreater(client.ttl(key),0)
                    client.persist(key)
                    self.assertFalse(attempt(0))
                    self.assertGreater(client.ttl(key),0)
                    client.delete(key)
                    self.assertTrue(attempt(0))
                    self.assertGreater(client.ttl(key),0)
            finally:
                proc.terminate()
                proc.wait(timeout=5)
