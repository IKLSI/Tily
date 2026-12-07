using System.Text.Json;
using Tily.Host.Bridge;
using Xunit;

namespace Tily.Core.Tests.Bridge;

public sealed class SerializedJsonTests
{
    private static readonly object State = new { Name = "dépôt « é »", Count = 2, Missing = (string?)null };

    [Fact]
    public void Serialize_WhenEmbeddedInMessage_ThenMatchesTheDirectSerialization()
    {
        var expected = JsonSerializer.Serialize(new { type = "git.state", state = State }, HostBridge.JsonOptions);

        var actual = JsonSerializer.Serialize(new { type = "git.state", state = SerializedJson.Of(State) }, HostBridge.JsonOptions);

        Assert.Equal(expected, actual);
    }

    [Fact]
    public void SameAs_WhenSameContent_ThenTrue()
    {
        var first = SerializedJson.Of(State);

        var same = first.SameAs(SerializedJson.Of(State));

        Assert.True(same);
    }

    [Fact]
    public void SameAs_WhenContentDiffers_ThenFalse()
    {
        var first = SerializedJson.Of(State);

        var same = first.SameAs(SerializedJson.Of(new { Name = "autre" }));

        Assert.False(same);
    }
}
