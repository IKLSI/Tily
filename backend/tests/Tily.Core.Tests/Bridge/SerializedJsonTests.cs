using System.Text;
using System.Text.Json;
using System.Text.Json.Nodes;
using Tily.Core.Appearance;
using Tily.Core.Json;
using Tily.Host.Bridge;
using Xunit;

namespace Tily.Core.Tests.Bridge;

public sealed class SerializedJsonTests
{
    private static readonly IReadOnlyList<FolderProjectModel> Projects = [new("/Users/kls/dépôt « é »", "Tily", null)];

    [Fact]
    public void Serialize_WhenEmbeddedInMessage_ThenMatchesTheDirectSerialization()
    {
        var expected = JsonNode.Parse(JsonSerializer.Serialize(Projects, HostBridge.JsonOptions.TypeInfo<IReadOnlyList<FolderProjectModel>>()));

        var actual = JsonNode.Parse(BridgeJson.Serialize(new AppearanceProjectsResolvedMessage(SerializedJson.Of(Projects, BridgeJson.Settings.IReadOnlyListFolderProjectModel))))!["projects"];

        Assert.True(JsonNode.DeepEquals(expected, actual));
    }

    [Fact]
    public void Of_WhenPayloadContext_ThenSameNamingAndEncodingAsTheBridge()
    {
        var json = Encoding.UTF8.GetString(SerializedJson.Of(Projects, BridgeJson.Settings.IReadOnlyListFolderProjectModel).Utf8);

        Assert.Equal(JsonSerializer.Serialize(Projects, HostBridge.JsonOptions.TypeInfo<IReadOnlyList<FolderProjectModel>>()), json);
    }

    [Fact]
    public void SameAs_WhenSameContent_ThenTrue()
    {
        var first = SerializedJson.Of(Projects, BridgeJson.Settings.IReadOnlyListFolderProjectModel);

        var same = first.SameAs(SerializedJson.Of(Projects, BridgeJson.Settings.IReadOnlyListFolderProjectModel));

        Assert.True(same);
    }

    [Fact]
    public void SameAs_WhenContentDiffers_ThenFalse()
    {
        var first = SerializedJson.Of(Projects, BridgeJson.Settings.IReadOnlyListFolderProjectModel);

        var same = first.SameAs(SerializedJson.Of([new("/Users/kls/autre", null, null)], BridgeJson.Settings.IReadOnlyListFolderProjectModel));

        Assert.False(same);
    }
}
