using Tily.Core.StatusLog;
using Tily.Core.Updates;

namespace Tily.Host.Bridge;

public sealed class UpdateFeed : IDisposable
{
    private const string Idle = "idle";
    private const string Checking = "checking";
    private const string UpToDate = "upToDate";
    private const string Available = "available";
    private const string Downloading = "downloading";
    private const string Ready = "ready";
    private const string Failed = "failed";
    private const string DownloadFolder = "updates";
    private const string NotInstalled = "Cette copie de Tily ne peut pas se mettre à jour seule (version de développement, ou dossier de l’application protégé en écriture) : téléchargez la nouvelle version depuis GitHub.";
    private static readonly TimeSpan FirstCheckDelay = TimeSpan.FromSeconds(10);
    private static readonly TimeSpan CheckPeriod = TimeSpan.FromHours(6);
    private static readonly TimeSpan ProgressInterval = TimeSpan.FromMilliseconds(200);

    private readonly object _gate = new();
    private readonly Action<IBridgeMessage> _post;
    private readonly string _currentVersion;
    private readonly string _appDirectory = AppContext.BaseDirectory;
    private readonly string _downloadDirectory;
    private readonly bool _installable;
    private readonly HttpClient _http;
    private readonly UpdateClient _client;
    private readonly ReleaseHistoryCache _history;
    private readonly Timer _timer;
    private bool? _autoCheck;
    private bool _autoInstall;
    private string? _declinedVersion;
    private string _status = Idle;
    private UpdateReleaseModel? _release;
    private IReadOnlyList<ReleaseHistoryModel> _releasesSinceCurrent = [];
    private string? _error;
    private string? _installerPath;
    private string? _pendingInstaller;
    private string? _installerSha256;
    private string? _pendingSha256;
    private DateTimeOffset? _checkedAt;
    private long _received;
    private long _total;
    private long _lastProgress;
    private CancellationTokenSource? _download;

    public UpdateFeed(Action<IBridgeMessage> post, string currentVersion, string dataDirectory)
    {
        _post = post;
        _currentVersion = currentVersion;
        _downloadDirectory = Path.Combine(dataDirectory, DownloadFolder);
        _installable = UpdateInstaller.IsInstalled(_appDirectory);
        _http = UpdateClient.CreateHttpClient(currentVersion);
        _client = new UpdateClient(_http);
        _history = new ReleaseHistoryCache(_client);
        _timer = new Timer(_ => _ = CheckAsync(false));
        _ = Task.Run(() =>
        {
            UpdateClient.Clean(_downloadDirectory);
            UpdateInstaller.CleanStaged(_appDirectory);
        });
    }

    public void Configure(UpdateSettingsModel settings)
    {
        bool downloadNow;
        bool autoCheckChanged;
        lock (_gate)
        {
            _autoInstall = settings.AutoInstall;
            downloadNow = ShouldDownloadAutomatically();
            autoCheckChanged = _autoCheck != settings.AutoCheck;
            _autoCheck = settings.AutoCheck;
        }

        if (downloadNow)
        {
            _ = Task.Run(DownloadAsync);
        }

        if (autoCheckChanged)
        {
            _timer.Change(settings.AutoCheck ? FirstCheckDelay : Timeout.InfiniteTimeSpan, settings.AutoCheck ? CheckPeriod : Timeout.InfiniteTimeSpan);
        }
    }

    private bool ShouldDownloadAutomatically() => _autoInstall && _installable && _status == Available && _release is not null && _release.Version != _declinedVersion;

    public void Handle(BridgeCommandModel command)
    {
        switch (command.Type)
        {
            case "update.check":
                _ = Task.Run(() => CheckAsync(true));
                break;
            case "update.install":
                if (!_installable)
                {
                    throw new InvalidOperationException(NotInstalled);
                }

                _ = Task.Run(DownloadAsync);
                break;
            case "update.cancel":
                CancelDownload();
                break;
            case "update.apply":
                Apply();
                break;
            case "update.history":
                _ = Task.Run(PostHistoryAsync);
                break;
            default:
                throw command.Unknown();
        }
    }

    public void PostState()
    {
        lock (_gate)
        {
            _post(new UpdateStateMessage(
                Current: _currentVersion,
                Status: _status,
                Release: _release is null ? null : new UpdateReleaseSummaryModel(
                    Version: _release.Version,
                    Name: _release.Name,
                    Notes: _release.Notes,
                    Url: _release.PageUrl.Length > 0 ? _release.PageUrl : UpdateSource.ReleasesPage,
                    PublishedAt: _release.PublishedAt,
                    Size: _release.Installer.Size,
                    Releases: _releasesSinceCurrent),
                Received: _received,
                Total: _total,
                Error: _error,
                CheckedAt: _checkedAt,
                Blocked: _installable ? null : NotInstalled,
                ReleasesPage: UpdateSource.ReleasesPage));
        }
    }

    private async Task CheckAsync(bool manual)
    {
        lock (_gate)
        {
            if (_status is Checking or Downloading or Ready)
            {
                if (manual)
                {
                    PostState();
                }

                return;
            }

            _status = Checking;
            _error = null;
        }

        PostState();
        var downloadNow = false;
        try
        {
            var latest = await _client.LatestAsync(CancellationToken.None);
            var release = latest.IsNewerThan(_currentVersion) ? latest : null;
            var releasesSinceCurrent = release is null ? [] : await ReleasesSinceCurrentAsync(release);
            lock (_gate)
            {
                _checkedAt = DateTimeOffset.Now;
                _release = release;
                _releasesSinceCurrent = releasesSinceCurrent;
                _status = _release is null ? UpToDate : Available;
                downloadNow = ShouldDownloadAutomatically();
            }
        }
        catch (Exception exception)
        {
            lock (_gate)
            {
                _checkedAt = DateTimeOffset.Now;
                Fail(IsUnreachable(exception) ? ErrorMessage(exception) : $"Vérification des mises à jour impossible : {UserErrorMessage.Of(exception)}");
            }
        }

        PostState();
        if (downloadNow)
        {
            await DownloadAsync();
        }
    }

    private async Task<IReadOnlyList<ReleaseHistoryModel>> ReleasesSinceCurrentAsync(UpdateReleaseModel release)
    {
        try
        {
            var history = await _history.GetAsync(false);
            if (history.All(entry => entry.Version != release.Version))
            {
                history = await _history.GetAsync(true);
            }

            return ReleaseHistory.Since(history, _currentVersion, release.Version);
        }
        catch (Exception exception) when (IsUnreachable(exception))
        {
            return [];
        }
    }

    private void Fail(string message)
    {
        _status = _release is null ? Failed : Available;
        _error = message;
    }

    private static bool IsUnreachable(Exception exception) => exception is UpdateException or HttpRequestException or IOException;

    private static string ErrorMessage(Exception exception) =>
        exception is UpdateException ? exception.Message : $"Impossible de joindre GitHub : {UserErrorMessage.Of(exception)}";

    private async Task PostHistoryAsync()
    {
        try
        {
            _post(new UpdateHistoryMessage(await _history.GetAsync(false)));
        }
        catch (Exception exception) when (IsUnreachable(exception))
        {
            _post(new UpdateHistoryFailedMessage(ErrorMessage(exception)));
        }
    }

    private async Task DownloadAsync()
    {
        UpdateAssetModel installer;
        CancellationTokenSource download;
        lock (_gate)
        {
            if (_status is Ready or Downloading || _release is null)
            {
                PostState();
                return;
            }

            installer = _release.Installer;
            download = new CancellationTokenSource();
            _download = download;
            _status = Downloading;
            _error = null;
            _received = 0;
            _total = installer.Size;
        }

        PostState();
        try
        {
            var path = await _client.DownloadAsync(installer, _downloadDirectory, ReportProgress, download.Token);
            await Task.Run(() => UpdateInstaller.Stage(path, _appDirectory), download.Token);

            lock (_gate)
            {
                _installerPath = path;
                _installerSha256 = installer.Sha256;
                _status = Ready;
            }
        }
        catch (OperationCanceledException)
        {
            lock (_gate)
            {
                _status = Available;
            }
        }
        catch (Exception exception)
        {
            lock (_gate)
            {
                _status = Failed;
                _error = exception is UpdateException ? exception.Message : $"Téléchargement de la mise à jour impossible : {UserErrorMessage.Of(exception)}";
            }
        }
        finally
        {
            lock (_gate)
            {
                _download = null;
            }

            download.Dispose();
        }

        PostState();
    }

    private void ReportProgress(long received, long total)
    {
        var now = Environment.TickCount64;
        lock (_gate)
        {
            _received = received;
            _total = total;
            if (now - _lastProgress < ProgressInterval.TotalMilliseconds && received < total)
            {
                return;
            }

            _lastProgress = now;
        }

        PostState();
    }

    private void CancelDownload()
    {
        lock (_gate)
        {
            _declinedVersion = _release?.Version;
            _download?.Cancel();
        }
    }

    private void Apply()
    {
        lock (_gate)
        {
            if (_status != Ready || _installerPath is null)
            {
                throw new InvalidOperationException("Aucune mise à jour téléchargée n’est prête à installer.");
            }

            if (!File.Exists(_installerPath))
            {
                _status = Available;
                _installerPath = null;
                PostState();
                throw new InvalidOperationException("L’installeur téléchargé a disparu : relancez « Installer et redémarrer » pour le télécharger à nouveau.");
            }

            _pendingInstaller = _installerPath;
            _pendingSha256 = _installerSha256;
        }

        _post(new UpdateRestartMessage());
    }

    public void InstallOnExit()
    {
        string? installer;
        string? sha256;
        bool relaunch;
        lock (_gate)
        {
            relaunch = _pendingInstaller is not null;
            installer = relaunch ? _pendingInstaller : _autoInstall && _status == Ready ? _installerPath : null;
            sha256 = relaunch ? _pendingSha256 : _installerSha256;
            _pendingInstaller = null;
            _pendingSha256 = null;
        }

        if (installer is null || sha256 is null)
        {
            return;
        }

        try
        {
            UpdateInstaller.Start(installer, sha256, _appDirectory, Environment.ProcessId, relaunch);
        }
        catch (Exception exception) when (exception is UpdateException or System.ComponentModel.Win32Exception or InvalidOperationException or IOException or UnauthorizedAccessException)
        {
            lock (_gate)
            {
                Fail(exception is UpdateException ? exception.Message : $"Lancement de l’installation impossible : {UserErrorMessage.Of(exception)}");
            }

            PostState();
        }
    }

    public void Dispose()
    {
        CancelDownload();
        _timer.Dispose();
        _http.Dispose();
    }
}
