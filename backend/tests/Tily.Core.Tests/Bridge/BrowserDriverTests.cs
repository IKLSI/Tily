using System.Text.Json;
using System.Text.Json.Nodes;
using Tily.Host.Bridge;
using Xunit;

namespace Tily.Core.Tests.Bridge;

public sealed class BrowserDriverTests
{
    private const string Pane = "pane-navigateur";
    private static readonly TimeSpan Timeout = TimeSpan.FromSeconds(5);
    private static readonly TimeSpan ShortTimeout = TimeSpan.FromMilliseconds(50);

    private readonly List<JsonElement> _sent = [];

    [Fact]
    public void CallAsync_WhenCalled_ThenSendsHostBrowserMessage()
    {
        var driver = NewDriver(Timeout);

        _ = driver.CallAsync("navigate", Pane, new JsonObject { ["url"] = "https://exemple.fr" });

        var message = Assert.Single(_sent);
        Assert.Equal("host.browser", message.GetProperty("type").GetString());
        Assert.Equal("navigate", message.GetProperty("operation").GetString());
        Assert.Equal(Pane, message.GetProperty("pane").GetString());
        Assert.Equal("https://exemple.fr", message.GetProperty("arguments").GetProperty("url").GetString());
    }

    [Fact]
    public async Task Complete_WhenResultArrives_ThenCallReturnsIt()
    {
        var driver = NewDriver(Timeout);
        var call = driver.CallAsync("snapshot", Pane);
        using var result = JsonDocument.Parse("\"image\"");

        driver.Complete(IdOf(_sent[0]), result.RootElement, null);

        Assert.Equal("image", (await call.WaitAsync(Timeout, TestContext.Current.CancellationToken)).GetString());
    }

    [Fact]
    public async Task Complete_WhenErrorArrives_ThenCallFailsInFrench()
    {
        var driver = NewDriver(Timeout);
        var call = driver.CallAsync("snapshot", Pane);

        driver.Complete(IdOf(_sent[0]), null, "vue absente");

        var exception = await Assert.ThrowsAsync<InvalidOperationException>(() => call.WaitAsync(Timeout, TestContext.Current.CancellationToken));
        Assert.Equal("Le navigateur a échoué : vue absente", exception.Message);
    }

    [Fact]
    public async Task Complete_WhenIdUnknown_ThenPendingCallIsUntouched()
    {
        var driver = NewDriver(Timeout);
        var call = driver.CallAsync("snapshot", Pane);

        driver.Complete(IdOf(_sent[0]) + 1, null, "autre appel");
        driver.Complete(IdOf(_sent[0]), null, null);

        Assert.Equal(JsonValueKind.Undefined, (await call.WaitAsync(Timeout, TestContext.Current.CancellationToken)).ValueKind);
    }

    [Fact]
    public async Task CallAsync_WhenNoAnswerBeforeTimeout_ThenFailsInFrench()
    {
        var driver = NewDriver(ShortTimeout);

        var exception = await Assert.ThrowsAsync<InvalidOperationException>(() => driver.CallAsync("snapshot", Pane).WaitAsync(Timeout, TestContext.Current.CancellationToken));

        Assert.Equal("Le navigateur ne répond pas.", exception.Message);
    }

    [Fact]
    public async Task CancelAll_WhenCallsPending_ThenEachFailsInFrench()
    {
        var driver = NewDriver(Timeout);
        var first = driver.CallAsync("snapshot", Pane);
        var second = driver.CallAsync("focus", Pane);

        driver.CancelAll();

        foreach (var call in new[] { first, second })
        {
            var exception = await Assert.ThrowsAsync<InvalidOperationException>(() => call.WaitAsync(Timeout, TestContext.Current.CancellationToken));
            Assert.Equal("Tily se ferme.", exception.Message);
        }
    }

    private BrowserDriver NewDriver(TimeSpan callTimeout) =>
        new(message => _sent.Add(JsonElement.Parse(BridgeJson.Serialize(message))), callTimeout);

    private static long IdOf(JsonElement message) => message.GetProperty("id").GetInt64();
}
