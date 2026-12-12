"""Windows test-only probe of the README launch command. No gameplay, Git writes or claim."""
import hashlib
import http.client
import json
import os
from pathlib import Path
import socket
import subprocess
import sys
import time

if sys.argv[1:] != ['--preflight-only']:
    sys.exit(2)
if os.name != 'nt' or not Path('scripts/serve.js').is_file():
    sys.exit(3)

host = '127.0.0.1'
port = 8765
url = f'http://{host}:{port}/'
flags = subprocess.CREATE_NO_WINDOW


def request(method, path, expected):
    connection = http.client.HTTPConnection(host, port, timeout=4)
    try:
        connection.request(method, path)
        reply = connection.getresponse()
        assert reply.status == expected, (method, path, reply.status)
        return reply.read()
    finally:
        connection.close()


def free():
    with socket.socket() as probe:
        probe.setsockopt(socket.SOL_SOCKET, socket.SO_EXCLUSIVEADDRUSE, 1)
        probe.bind((host, port))


def launch(shell):
    args = [shell, '-NoLogo', '-NoProfile', '-NonInteractive', '-Command',
            'npm.cmd start; exit $LASTEXITCODE']
    free()
    child = subprocess.Popen(args, stdout=subprocess.PIPE, stderr=subprocess.STDOUT,
                             creationflags=flags)
    try:
        for _ in range(100):
            assert child.poll() is None, 'launch failed'
            try:
                home = request('GET', '/', 200)
                break
            except ConnectionRefusedError:
                time.sleep(.05)
        else:
            raise RuntimeError('start timeout')
        assert home == Path('index.html').read_bytes()
        assert 'ゲームを開始' in home.decode('utf-8')
        assert not request('HEAD', '/', 200)
        resources = [Path('index.html')]
        for folder in ['src', 'data', 'styles', 'assets']:
            resources.extend(p for p in sorted(Path(folder).rglob('*'))
                             if p.suffix in {'.js', '.css', '.png', '.ogg', '.wav'})
        digests = {}
        for path in resources:
            name = path.as_posix()
            resource = request('GET', '/' + name, 200)
            assert resource == path.read_bytes(), name
            digests[name] = hashlib.sha256(resource).hexdigest()
        rejected = [['GET', '/docs/SPEC.md'], ['GET', '/.git/HEAD'],
                    ['GET', '/src/../package.json'], ['GET', '/src/%2e%2e/index.html'],
                    ['GET', '/data/missing.js'], ['POST', '/'], ['GET', '/tests/browser.js']]
        for method, path in rejected:
            request(method, path, 404)
        second = subprocess.run(args, creationflags=flags, capture_output=True, timeout=15)
        assert second.returncode != 0 and b'127.0.0.1:8765' in second.stdout + second.stderr
        assert request('GET', '/', 200) == home
        return dict(shell=shell, argv='npm.cmd start', default=url, sha256=digests,
                    duplicateExit=second.returncode, firstStillServing=True, denied404=rejected,
                    launcher=hashlib.sha256(Path('scripts/serve.js').read_bytes()).hexdigest())
    finally:
        if child.poll() is None:
            # Only the subprocess tree just started by this probe.
            subprocess.run(['taskkill.exe', '/PID', str(child.pid), '/T', '/F'],
                           creationflags=flags, capture_output=True, check=True)
        output = child.communicate(timeout=8)[0]
        if url.encode() not in output:
            raise RuntimeError('launch did not announce the default origin')
        for _ in range(100):
            try:
                free()
                break
            except OSError:
                time.sleep(.05)
        else:
            raise RuntimeError('launcher did not release port')


negative = []
for variant in [[], ['--invalid'], ['--preflight-only', 'extra']]:
    result = subprocess.run([sys.executable, '-B', __file__, *variant], creationflags=flags)
    assert result.returncode == 2
    negative.append(dict(args=variant, exit=result.returncode))
    free()
for host_shell in ['powershell.exe', 'pwsh.exe']:
    print(json.dumps(dict(preflightOnly=True, argumentChecks=negative, **launch(host_shell))), flush=True)
