using System.Text.Json;
using System.Text.Json.Nodes;
using Tily.Core.Browser;
using Tily.Core.Json;
using Tily.Core.StatusLog;

namespace Tily.Host.Bridge;

public sealed class BrowserFeed : IDisposable
{
    public const string Prefix = """{"type":"browser.""";
    public const string DriverPrefix = """{"type":"host.browser""";
    private const string UnexpectedBrowserAnswer = "Réponse inattendue du navigateur : réessayez après tily_browser_snapshot.";
    private static readonly TimeSpan NavigationTimeout = TimeSpan.FromSeconds(30);

    private readonly HostLoop _loop;
    private readonly Action<IBridgeMessage> _post;
    private readonly BrowserDriver _driver;
    private readonly Dictionary<string, BrowserView> _views = new();
    private readonly BrowserCallbacks _callbacks;
    private readonly Func<IReadOnlyList<string>> _shortcutChords;

    public BrowserFeed(HostLoop loop, Action<IBridgeMessage> post, Action<IBridgeMessage> sendToShell, Func<IReadOnlyList<string>> shortcutChords)
    {
        _shortcutChords = shortcutChords;
        _loop = loop;
        _post = post;
        _driver = new BrowserDriver(sendToShell);
        _callbacks = new BrowserCallbacks(PostState, PostNewPane, PostKey, PostFocused);
    }

    public void Receive(string json)
    {
        BrowserCommandModel? command;
        try
        {
            command = JsonSerializer.Deserialize(json, BridgeJson.Options.TypeInfo<BrowserCommandModel>());
        }
        catch (JsonException)
        {
            _post(BridgeError.Of("Message du navigateur illisible."));
            return;
        }

        switch (command?.Type)
        {
            case null:
                return;
            case "host.browserResult":
                _driver.Complete(command.Id, command.Result, command.Error);
                return;
            case "host.browserEvent":
                if (command.Pane is { } pane && _views.TryGetValue(pane, out var view))
                {
                    view.Receive(command);
                }

                return;
            default:
                _ = HandleAsync(command);
                return;
        }
    }

    private async Task HandleAsync(BrowserCommandModel command)
    {
        try
        {
            var result = await DispatchAsync(command);
            if (command.Request > 0)
            {
                _post(new BrowserReplyMessage(command.Request, result ?? SerializedJson.Of(new JsonObject(), BridgeJson.Browser.JsonObject)));
            }
        }
        catch (Exception exception) when (exception is ArgumentException or KeyNotFoundException)
        {
            PostFailure(command, UnexpectedBrowserAnswer);
        }
        catch (Exception exception) when (exception is InvalidOperationException or TimeoutException)
        {
            PostFailure(command, exception.Message);
        }
        catch (Exception exception)
        {
            PostFailure(command, $"Action du navigateur impossible : {UserErrorMessage.Of(exception)}");
        }
    }

    private void PostFailure(BrowserCommandModel command, string message) =>
        _post(command.Request > 0 ? new RequestFailedMessage("browser.reply", command.Request, message) : BridgeError.Of(message));

    private async Task<SerializedJson?> DispatchAsync(BrowserCommandModel command)
    {
        switch (command.Type)
        {
            case "browser.attach":
                await AttachAsync(command);
                return null;
            case "browser.bounds":
                if (Find(command) is { } bounded)
                {
                    await bounded.SetBoundsAsync(command.X, command.Y, Math.Max(0, command.Width), Math.Max(0, command.Height), command.Visible);
                }

                return null;
            case "browser.snapshot":
                return SerializedJson.Of(new BrowserImageModel(await Require(command).SnapshotAsync()), BridgeJson.Browser.BrowserImageModel);
            case "browser.navigate":
                var url = BrowserAddress.Normalize(command.Url);
                if (command.Request > 0)
                {
                    return SerializedJson.Of(await Require(command).NavigateAndWaitAsync(url, NavigationTimeout), BridgeJson.Browser.BrowserNavigationModel);
                }

                await Require(command).NavigateAsync(url);
                return null;
            case "browser.back":
                await Require(command).BackAsync();
                return null;
            case "browser.reload":
                if (command.Request > 0)
                {
                    return SerializedJson.Of(await Require(command).ReloadAndWaitAsync(NavigationTimeout), BridgeJson.Browser.BrowserNavigationModel);
                }

                await Require(command).ReloadAsync();
                return null;
            case "browser.viewport":
                var view = Require(command);
                await view.SetViewportAsync(BrowserViewports.Parse(command.Viewport));
                return SerializedJson.Of(view.State(), BridgeJson.Browser.BrowserStateModel);
            case "browser.devtools":
                await Require(command).OpenDevToolsAsync();
                return null;
            case "browser.focus":
                if (Find(command) is { } focused)
                {
                    await focused.FocusAsync();
                }

                return null;
            case "browser.close":
                await CloseAsync(command.Pane);
                return null;
            case "browser.console":
                return SerializedJson.Of(Require(command).Log.Console(Level(command.Level), command.SinceLoad, Math.Max(1, command.Limit)), BridgeJson.Browser.BrowserEntriesModelBrowserConsoleEntryModel);
            case "browser.network":
                return SerializedJson.Of(Require(command).Log.Network(command.FailedOnly, command.SinceLoad, Math.Max(1, command.Limit)), BridgeJson.Browser.BrowserEntriesModelBrowserNetworkEntryModel);
            default:
                return await DispatchPageActionAsync(command);
        }
    }

    private async Task<SerializedJson?> DispatchPageActionAsync(BrowserCommandModel command)
    {
        switch (command.Type)
        {
            case "browser.screenshot":
                return SerializedJson.Of(await Actions(command).CaptureAsync(BrowserViewports.Parse(command.Viewport), command.FullPage), BridgeJson.Browser.BrowserCaptureModel);
            case "browser.pageSnapshot":
                return SerializedJson.Of(await Actions(command).PageSnapshotAsync(), BridgeJson.Browser.BrowserSnapshotModel);
            case "browser.click":
                return SerializedJson.Of(await Actions(command).ClickAsync(Reference(command)), BridgeJson.Browser.BrowserActionModel);
            case "browser.type":
                return SerializedJson.Of(await Actions(command).TypeAsync(Reference(command), command.Text ?? throw new InvalidOperationException("Indiquez le texte à saisir."), command.Clear, command.Submit), BridgeJson.Browser.BrowserActionModel);
            case "browser.press":
                return SerializedJson.Of(await Actions(command).PressAsync(command.Chord ?? throw new InvalidOperationException("Indiquez la touche à presser.")), BridgeJson.Browser.BrowserActionModel);
            case "browser.select":
                return SerializedJson.Of(await Actions(command).SelectOptionAsync(Reference(command), command.Option ?? throw new InvalidOperationException("Indiquez l’option à choisir.")), BridgeJson.Browser.BrowserActionModel);
            case "browser.waitFor":
                return SerializedJson.Of(await Actions(command).WaitForAsync(command.Text, command.Ref, command.Url, command.Gone, command.TimeoutMs), BridgeJson.Browser.BrowserWaitModel);
            case "browser.evaluate":
                return SerializedJson.Of(await Actions(command).EvaluateAsync(command.Expression ?? throw new InvalidOperationException("Indiquez l’expression à évaluer.")), BridgeJson.Browser.BrowserEvaluationModel);
            default:
                throw new InvalidOperationException($"Commande inconnue : {command.Type}");
        }
    }

    public async Task UpdateShortcutsAsync()
    {
        var chords = _shortcutChords();
        foreach (var view in _views.Values.ToList())
        {
            try
            {
                await view.UpdateShortcutsAsync(chords);
            }
            catch (Exception exception)
            {
                _post(BridgeError.Of($"Raccourcis non transmis au navigateur : {UserErrorMessage.Of(exception)}"));
            }
        }
    }

    private async Task AttachAsync(BrowserCommandModel command)
    {
        var paneId = command.Pane ?? throw new InvalidOperationException("Identifiant de pane manquant.");
        if (_views.ContainsKey(paneId))
        {
            return;
        }

        var view = new BrowserView(paneId, BrowserViewports.Parse(command.Viewport), _driver, _loop, _callbacks);
        _views[paneId] = view;
        try
        {
            await view.InitializeAsync(BrowserAddress.IsAllowed(command.Url) ? command.Url! : BrowserAddress.Blank, _shortcutChords(), command.Isolated);
        }
        catch (Exception exception) when (exception is InvalidOperationException or ArgumentException or KeyNotFoundException)
        {
            await CloseAsync(paneId);
            _post(new BrowserFailedMessage(paneId, $"Le navigateur n’a pas pu démarrer : {UserErrorMessage.Of(exception)}"));
        }
    }

    private static BrowserLogLevel Level(string? level) => level switch
    {
        null or "" or "log" => BrowserLogLevel.Log,
        "debug" => BrowserLogLevel.Debug,
        "warn" => BrowserLogLevel.Warn,
        "error" => BrowserLogLevel.Error,
        _ => throw new InvalidOperationException($"Niveau inconnu : « {level} ». Choisissez debug, log, warn ou error.")
    };

    private static string Reference(BrowserCommandModel command) => command.Ref ?? throw new InvalidOperationException("Indiquez la référence de l’élément (tily_browser_snapshot).");

    private BrowserView? Find(BrowserCommandModel command) => command.Pane is { } paneId && _views.TryGetValue(paneId, out var view) ? view : null;

    private BrowserPageActions Actions(BrowserCommandModel command) => Require(command).Actions;

    private BrowserView Require(BrowserCommandModel command) =>
        Find(command) is { Ready: true } view ? view : throw new InvalidOperationException("Ce pane navigateur n’a pas encore démarré : affichez-le d’abord (tily_focus).");

    private async Task CloseAsync(string? paneId)
    {
        if (paneId is null || !_views.Remove(paneId, out var view))
        {
            return;
        }

        view.Fail();
        try
        {
            await view.CloseAsync();
        }
        catch (InvalidOperationException)
        {
        }
    }

    private void PostState(BrowserView view) => _post(new BrowserStateMessage(view.State()));

    private void PostNewPane(BrowserView view, string url) => _post(new BrowserNewPaneMessage(view.PaneId, url));

    private void PostFocused(BrowserView view) => _post(new BrowserFocusedMessage(view.PaneId));

    private void PostKey(BrowserView view, JsonElement key) => _post(new BrowserKeyMessage(view.PaneId, key));

    public void Dispose()
    {
        foreach (var view in _views.Values)
        {
            view.Fail();
        }

        _views.Clear();
        _driver.CancelAll();
    }
}
