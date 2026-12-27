using System.Diagnostics;
using System.Text.Json;
using System.Text.Json.Nodes;
using Tily.Core.Browser;
using Tily.Core.Mcp;

namespace Tily.Host.Bridge;

internal sealed class BrowserPageActions
{
    private const string ErrorPrefix = "Error: ";
    private const int RenderSettleMs = 150;
    private static readonly string RenderSettleScript = $"new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(resolve, {RenderSettleMs}))))";
    private static readonly TimeSpan SettleDelay = TimeSpan.FromMilliseconds(300);
    private static readonly TimeSpan PollDelay = TimeSpan.FromMilliseconds(150);

    private readonly BrowserView _view;

    public BrowserPageActions(BrowserView view) => _view = view;

    public async Task<BrowserCaptureModel> CaptureAsync(BrowserViewport viewport, bool fullPage)
    {
        var size = BrowserViewports.Capture(viewport);
        try
        {
            await _view.BeginOffscreenActionAsync(size);

            await _view.CdpAsync("Emulation.setDeviceMetricsOverride", new JsonObject { ["width"] = size.Width, ["height"] = size.Height, ["deviceScaleFactor"] = size.Scale, ["mobile"] = size.Mobile });
            await _view.CdpAsync("Runtime.evaluate", new JsonObject { ["expression"] = RenderSettleScript, ["awaitPromise"] = true });
            var (width, height) = fullPage ? await ContentSizeAsync() : (size.Width, size.Height);
            var parameters = fullPage
                ? new JsonObject { ["format"] = "png", ["captureBeyondViewport"] = true, ["clip"] = new JsonObject { ["x"] = 0, ["y"] = 0, ["width"] = width, ["height"] = height, ["scale"] = 1 } }
                : new JsonObject { ["format"] = "png" };
            var capture = await _view.CdpAsync("Page.captureScreenshot", parameters);
            var data = capture.GetProperty("data").GetString() ?? string.Empty;
            return new BrowserCaptureModel(data, width, height, size.Scale, BrowserViewports.Name(viewport), _view.Url, _view.Title);
        }
        finally
        {
            try
            {
                await _view.CdpAsync("Emulation.clearDeviceMetricsOverride");
                await _view.ApplyViewportAsync();
            }
            finally
            {
                await _view.EndOffscreenActionAsync();
            }
        }
    }

    public Task<BrowserSnapshotModel> PageSnapshotAsync() => InteractAsync(async () =>
    {
        var value = await RunAgentAsync("window.__tilyAgent.snapshot()");
        return new BrowserSnapshotModel(
            value.GetProperty("url").GetString() ?? _view.Url,
            value.GetProperty("title").GetString() ?? _view.Title,
            value.GetProperty("count").GetInt32(),
            value.GetProperty("total").GetInt32(),
            value.GetProperty("truncated").GetBoolean(),
            value.GetProperty("text").GetString() ?? string.Empty);
    });

    public Task<BrowserActionModel> ClickAsync(string reference) => InteractAsync(async () =>
    {
        var target = await RunAgentAsync($"window.__tilyAgent.target({Quote(reference)})");
        var x = target.GetProperty("x").GetDouble();
        var y = target.GetProperty("y").GetDouble();
        await _view.CdpAsync("Input.dispatchMouseEvent", new JsonObject { ["type"] = "mouseMoved", ["x"] = x, ["y"] = y });
        await _view.CdpAsync("Input.dispatchMouseEvent", new JsonObject { ["type"] = "mousePressed", ["x"] = x, ["y"] = y, ["button"] = "left", ["buttons"] = 1, ["clickCount"] = 1 });
        await _view.CdpAsync("Input.dispatchMouseEvent", new JsonObject { ["type"] = "mouseReleased", ["x"] = x, ["y"] = y, ["button"] = "left", ["buttons"] = 0, ["clickCount"] = 1 });
        await Task.Delay(SettleDelay);
        return Acted("click", Describe(target), null);
    });

    public Task<BrowserActionModel> TypeAsync(string reference, string text, bool clear, bool submit) => InteractAsync(async () =>
    {
        var target = await RunAgentAsync($"window.__tilyAgent.focus({Quote(reference)}, {(clear ? "true" : "false")})");
        await _view.CdpAsync("Input.insertText", new JsonObject { ["text"] = text });
        if (submit)
        {
            await PressKeyAsync(BrowserKeys.Parse("Enter"));
        }

        await Task.Delay(SettleDelay);
        return Acted("type", Describe(target), submit ? "validé avec Entrée" : null);
    });

    public Task<BrowserActionModel> PressAsync(string chord) => InteractAsync(async () =>
    {
        await PressKeyAsync(BrowserKeys.Parse(chord));
        await Task.Delay(SettleDelay);
        return Acted("press", null, chord);
    });

    public Task<BrowserActionModel> SelectOptionAsync(string reference, string option) => InteractAsync(async () =>
    {
        var chosen = await RunAgentAsync($"window.__tilyAgent.select({Quote(reference)}, {Quote(option)})");
        await Task.Delay(SettleDelay);
        return Acted("select", reference, chosen.GetProperty("selected").GetString());
    });

    public Task<BrowserWaitModel> WaitForAsync(string? text, string? reference, string? url, bool gone, int timeoutMs) => InteractAsync(async () =>
    {
        var condition = new JsonObject { ["text"] = text, ["ref"] = reference, ["url"] = url }.ToJsonString();
        var clock = Stopwatch.StartNew();
        while (true)
        {
            if (_view.Closed)
            {
                throw new InvalidOperationException(BrowserView.ClosedMessage);
            }

            var met = false;
            try
            {
                met = (await RunAgentAsync($"window.__tilyAgent.check({condition})")).GetBoolean();
            }
            catch (InvalidOperationException)
            {
            }

            if (met != gone || clock.ElapsedMilliseconds >= timeoutMs)
            {
                return new BrowserWaitModel(met != gone, (int)clock.ElapsedMilliseconds, _view.Url, _view.Title);
            }

            await Task.Delay(PollDelay);
        }
    });

    public async Task<BrowserEvaluationModel> EvaluateAsync(string expression)
    {
        var response = await _view.CdpAsync("Runtime.evaluate", new JsonObject { ["expression"] = expression, ["returnByValue"] = true, ["awaitPromise"] = true, ["userGesture"] = true });
        ThrowIfFailed(response);
        var result = response.GetProperty("result");
        var type = result.TryGetProperty("type", out var kind) ? kind.GetString() ?? "undefined" : "undefined";
        var value = result.TryGetProperty("value", out var raw)
            ? raw.ValueKind == JsonValueKind.String ? raw.GetString() ?? string.Empty : raw.GetRawText()
            : result.TryGetProperty("description", out var description) ? description.GetString() ?? type : type;
        var truncated = value.Length > McpBrowser.MaxResultChars;
        return new BrowserEvaluationModel(truncated ? value[..McpBrowser.MaxResultChars] : value, type, truncated, _view.Url, _view.Title);
    }

    private async Task<T> InteractAsync<T>(Func<Task<T>> action)
    {
        try
        {
            await _view.BeginOffscreenActionAsync(BrowserViewports.Capture(_view.Viewport));
            return await action();
        }
        finally
        {
            await _view.EndOffscreenActionAsync();
        }
    }

    private async Task<JsonElement> RunAgentAsync(string call)
    {
        var response = await _view.CdpAsync("Runtime.evaluate", new JsonObject { ["expression"] = BrowserAgentScript.Prepare(call), ["returnByValue"] = true });
        ThrowIfFailed(response);
        return response.GetProperty("result").GetProperty("value");
    }

    private static void ThrowIfFailed(JsonElement response)
    {
        if (!response.TryGetProperty("exceptionDetails", out var details))
        {
            return;
        }

        var text = details.TryGetProperty("exception", out var exception) && exception.TryGetProperty("description", out var description)
            ? description.GetString() ?? string.Empty
            : details.TryGetProperty("text", out var fallback) ? fallback.GetString() ?? string.Empty : string.Empty;
        var line = text.Split('\n')[0];
        throw new InvalidOperationException(line.StartsWith(ErrorPrefix, StringComparison.Ordinal) ? line[ErrorPrefix.Length..] : line);
    }

    private async Task PressKeyAsync(BrowserKeyModel key)
    {
        var type = key.Text is null ? "rawKeyDown" : "keyDown";
        var keyDown = KeyEvent(type, key);
        if (key.Text is not null)
        {
            keyDown["text"] = key.Text;
            keyDown["unmodifiedText"] = key.Text;
        }

        await _view.CdpAsync("Input.dispatchKeyEvent", keyDown);
        await _view.CdpAsync("Input.dispatchKeyEvent", KeyEvent("keyUp", key));
    }

    private static JsonObject KeyEvent(string type, BrowserKeyModel key) =>
        new() { ["type"] = type, ["modifiers"] = key.Modifiers, ["key"] = key.Key, ["code"] = key.Code, ["windowsVirtualKeyCode"] = key.VirtualKeyCode };

    private async Task<(int Width, int Height)> ContentSizeAsync()
    {
        var metrics = await _view.CdpAsync("Page.getLayoutMetrics");
        var content = metrics.GetProperty("cssContentSize");
        var width = (int)Math.Ceiling(content.GetProperty("width").GetDouble());
        var height = (int)Math.Min(Math.Ceiling(content.GetProperty("height").GetDouble()), BrowserCaptureModel.MaxFullPageHeight);
        return (width, height);
    }

    private BrowserActionModel Acted(string action, string? target, string? detail) =>
        new(action, target, detail, _view.Url, _view.Title, _view.Loading, _view.Log.ErrorCount());

    private static string Describe(JsonElement target) =>
        $"{target.GetProperty("role").GetString()} \"{target.GetProperty("name").GetString()}\"";

    private static string Quote(string value) => JsonValue.Create(value).ToJsonString();
}
