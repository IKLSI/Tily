using System.Text.Json;
using Tily.Core.Json;
using Tily.Core.Session;
using Tily.Core.Settings;
using Tily.Core.Shell;
using Tily.Core.StatusLog;

namespace Tily.Host.Bridge;

public sealed class SessionFeed
{
    public const string TextSavePrefix = """{"type":"text.save",""";
    public const string SessionSavePrefix = """{"type":"session.save",""";

    private readonly string _dataDirectory;
    private readonly string _version;
    private readonly SessionRepository _sessions;
    private readonly SettingsFeed _settings;
    private readonly AppearanceFeed _appearance;
    private readonly BackgroundQueue _writes;
    private readonly Action<IBridgeMessage> _post;
    private PaneTextRepository _texts;

    public SessionFeed(string dataDirectory, string version, SettingsFeed settings, AppearanceFeed appearance, BackgroundQueue writes, Action<IBridgeMessage> post)
    {
        _dataDirectory = dataDirectory;
        _version = version;
        _sessions = new SessionRepository(dataDirectory);
        _settings = settings;
        _appearance = appearance;
        _writes = writes;
        _post = post;
        _texts = new PaneTextRepository(dataDirectory, PersistenceSettingsModel.Default.MaxTextBytes);
    }

    public void ReceiveSession(string json) => _writes.Enqueue(() => SaveSession(json));

    public void ReceiveText(string json)
    {
        var texts = _texts;
        _writes.Enqueue(() => SaveText(json, texts));
    }

    public void UsePersistence(PersistenceSettingsModel persistence) =>
        _texts = new PaneTextRepository(_dataDirectory, persistence.MaxTextBytes);

    public void SendHello()
    {
        var loaded = _sessions.Load();
        var session = loaded.Session ?? SessionFactory.Initial();
        var text = _texts.Load();
        _post(new AppHelloMessage(
            _version,
            session,
            ShellCatalog.Profiles(_settings.ShellPaths),
            Environment.GetFolderPath(Environment.SpecialFolder.UserProfile),
            text,
            _settings.Current.Persistence,
            _settings.Current.Appearance,
            _appearance.Hello(),
            _settings.Current.Shortcuts));
    }

    private void SaveSession(string json)
    {
        if (Read<SessionSaveCommandModel>(json) is not { } command)
        {
            return;
        }

        var session = command.Session ?? throw new InvalidOperationException("Session manquante.");
        Persist(() => _sessions.Save(session).IsValid);
    }

    private void SaveText(string json, PaneTextRepository texts)
    {
        if (Read<TextSaveCommandModel>(json) is not { } command)
        {
            return;
        }

        var text = command.Text ?? throw new InvalidOperationException("Texte des terminaux manquant.");
        var keep = command.Keep ?? throw new InvalidOperationException("Liste des panes à conserver manquante.");
        Persist(() =>
        {
            texts.Save(text, keep);
            return true;
        });
    }

    private T? Read<T>(string json) where T : class
    {
        try
        {
            return JsonSerializer.Deserialize(json, HostBridge.JsonOptions.TypeInfo<T>());
        }
        catch (JsonException)
        {
            _post(BridgeError.Of(HostBridge.UnreadableMessage));
            return null;
        }
    }

    private void Persist(Func<bool> write)
    {
        bool saved;
        try
        {
            saved = write();
        }
        catch (Exception exception) when (exception is IOException or UnauthorizedAccessException)
        {
            saved = false;
        }

        if (!saved)
        {
            _post(new SessionSaveFailedMessage());
        }
    }
}
