using System.Text.Json;
using Tily.Core.Json;
using Tily.Core.Session;
using Tily.Core.Settings;
using Tily.Core.Shell;
using Tily.Core.Shortcuts;
using Tily.Core.StatusLog;

namespace Tily.Host.Bridge;

public sealed class SettingsFeed
{
    private readonly HostLoop _loop;
    private readonly SettingsService _service;
    private readonly Func<AgentsDescriptionModel> _describeAgents;
    private readonly Func<McpDescriptionModel> _describeMcp;
    private readonly Action<SettingsModel> _applied;
    private readonly Action<IBridgeMessage> _post;
    private readonly Action<IBridgeMessage> _postNow;

    public SettingsFeed(HostLoop loop, string dataDirectory, Func<AgentsDescriptionModel> describeAgents, Func<McpDescriptionModel> describeMcp, Action<SettingsModel> applied, Action<IBridgeMessage> post, Action<IBridgeMessage> postNow)
    {
        _loop = loop;
        _service = new SettingsService(dataDirectory);
        _describeAgents = describeAgents;
        _describeMcp = describeMcp;
        _applied = applied;
        _post = post;
        _postNow = postNow;
        Current = _service.Load();
    }

    public SettingsModel Current { get; private set; }

    public ShellPathsModel ShellPaths { get; private set; } = ShellPathsModel.Empty;

    public void Handle(BridgeCommandModel command)
    {
        switch (command.Type)
        {
            case "settings.get":
                PostResult(false);
                break;
            case "settings.save":
                Save(command);
                break;
            case "appearance.fontSize":
                SaveFontSize(command);
                break;
            case "settings.export":
                Export(command.RequirePath());
                break;
            case "settings.import":
                Import(command.RequirePath());
                break;
            default:
                throw command.Unknown();
        }
    }

    public void ApplyCurrent() => Apply(Current);

    public void PostResult(bool saved)
    {
        var snapshot = _service.Snapshot(Current);
        _post(new SettingsResultMessage(
            snapshot.Settings,
            snapshot.Shells,
            snapshot.Files,
            snapshot.Warnings,
            ShellCatalog.Profiles(ShellPaths),
            Current.Persistence,
            _describeAgents(),
            _describeMcp(),
            ShortcutSettingsModel.Default,
            saved));
    }

    public void RememberWorktreeFolder(string project, string folder) =>
        _loop.TryEnqueue(() =>
        {
            try
            {
                _service.RememberWorktreeFolder(Current, project, folder);
            }
            catch (Exception exception)
            {
                _postNow(BridgeError.Of(UserErrorMessage.Of(exception)));
            }
        });

    private void Apply(SettingsModel settings)
    {
        Current = settings;
        ShellPaths = SettingsService.ShellPaths(settings);
        _applied(settings);
    }

    public void SaveProjectColor(string project, string? color) =>
        Current.Appearance = _service.SaveAppearance(Current.Appearance.WithProjectColor(project, color));

    private void SaveFontSize(BridgeCommandModel command)
    {
        Current.Appearance = _service.SaveAppearance(Current.Appearance with { FontSize = command.FontSize });
        _post(new AppearanceChangedMessage(Current.Appearance.FontSize));
    }

    private void Save(BridgeCommandModel command)
    {
        var settings = command.Settings?.Deserialize(HostBridge.JsonOptions.TypeInfo<SettingsModel>()) ?? throw new InvalidOperationException("Réglages manquants.");
        var result = _service.Save(settings);
        if (!result.IsValid)
        {
            throw new InvalidOperationException($"Réglages refusés : {result.Error}");
        }

        Apply(settings);
        PostResult(true);
    }

    private void Export(string path)
    {
        try
        {
            _service.Export(Current, path);
        }
        catch (Exception exception)
        {
            _postNow(BridgeError.Of($"Export des préférences impossible : {UserErrorMessage.Of(exception)}"));
        }
    }

    private void Import(string path)
    {
        try
        {
            var result = _service.Import(path);
            if (result.Settings is null)
            {
                _postNow(BridgeError.Of(result.Error ?? "Import des préférences impossible."));
                return;
            }

            _postNow(new SettingsImportedMessage(result.Settings, path, result.Warnings));
        }
        catch (Exception exception)
        {
            _postNow(BridgeError.Of($"Import des préférences impossible : {UserErrorMessage.Of(exception)}"));
        }
    }

}
