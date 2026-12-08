using Tily.Core.Appearance;
using Tily.Core.Settings;

namespace Tily.Host.Bridge;

public sealed class AppearanceFeed
{
    private readonly SettingsFeed _settings;
    private readonly Action<IBridgeMessage> _post;
    private readonly BackgroundQueue _queue;
    private IReadOnlyList<string> _paths = [];
    private SerializedJson? _postedState;
    private SerializedJson? _postedProjects;

    public AppearanceFeed(SettingsFeed settings, Action<IBridgeMessage> post, Action<Exception> onError)
    {
        _settings = settings;
        _post = post;
        _queue = new BackgroundQueue(onError);
    }

    public AppearanceHelloModel Hello()
    {
        var state = SerializedJson.Of(AccentResolver.Resolve(_settings.Current.Appearance), BridgeJson.Settings.AppearanceStateModel);
        _postedState = state;
        _queue.Enqueue(() => _postedProjects = null);
        return new AppearanceHelloModel(state, AccentPresets.All);
    }

    public void Handle(BridgeCommandModel command)
    {
        switch (command.Type)
        {
            case "appearance.projects":
                _paths = command.Paths ?? [];
                RefreshProjects();
                break;
            case "appearance.projectColor":
                _settings.SaveProjectColor(command.Project ?? throw new InvalidOperationException("Projet manquant."), command.Color);
                RefreshProjects();
                break;
            case "appearance.preview":
                Preview(command.Color, command.ColorScheme);
                break;
            default:
                throw command.Unknown();
        }
    }

    public void Refresh() => PostTheme(_settings.Current.Appearance);

    private void Preview(string? accent, string? colorScheme)
    {
        var current = _settings.Current.Appearance;
        PostTheme((current with { Accent = accent, ColorScheme = colorScheme ?? current.ColorScheme }).Normalized());
    }

    private void PostTheme(AppearanceSettingsModel appearance)
    {
        var state = SerializedJson.Of(AccentResolver.Resolve(appearance), BridgeJson.Settings.AppearanceStateModel);
        if (!state.SameAs(_postedState))
        {
            _postedState = state;
            _post(new AppearanceThemeMessage(state));
        }

        RefreshProjects();
    }

    private void RefreshProjects()
    {
        var settings = _settings.Current;
        var paths = _paths;
        _queue.Enqueue(() =>
        {
            var projects = SerializedJson.Of(AccentResolver.ProjectsOf(settings, paths), BridgeJson.Settings.IReadOnlyListFolderProjectModel);
            if (projects.SameAs(_postedProjects))
            {
                return;
            }

            _postedProjects = projects;
            _post(new AppearanceProjectsResolvedMessage(projects));
        });
    }
}
