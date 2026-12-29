import React from 'react';
import './App.css';

import Playlist from '../PlayList/PlayList';
import SearchBar from '../SearchBar/SearchBar';
import SearchResults from '../SearchResults/SearchResults';
import Spotify from '../../util/spotify';

class App extends React.Component {
  constructor(props){
    super(props);
    this.state = {
      searchResults: [],
      playlistName: 'New Playlist',
      playlistTracks: []
    };
    this.search = this.search.bind(this);
    this.addTrack = this.addTrack.bind(this);
    this.removeTrack = this.removeTrack.bind(this);
    this.updatePlaylistName = this.updatePlaylistName.bind(this);
    this.savePlaylist = this.savePlaylist.bind(this);
  }
  componentDidMount(){
  const term = sessionStorage.getItem("term");
  if(term && window.location.search.includes("code=")){
    this.search(term);
     }
  }

  search(term){
    Spotify.search(term).then(searchResults => {
      this.setState({searchResults: searchResults});
    });
  }

  addTrack(track){
    const { playlistTracks, searchResults } = this.state;
    if(playlistTracks.find(saved => saved.id === track.id)){
      return;
    }
    this.setState({
      playlistTracks: [...playlistTracks, track],
      searchResults: searchResults.filter(item => item.id !== track.id)
    });
  }

  removeTrack(track){
    const { playlistTracks, searchResults } = this.state;
    this.setState({
      playlistTracks: playlistTracks.filter(item => item.id !== track.id),
      searchResults: [track, ...searchResults]
    });
  }

  updatePlaylistName(name){
    this.setState({playlistName: name});
  }

  savePlaylist(){
    const trackUris = this.state.playlistTracks.map(track => track.uri);
    if(!trackUris.length) return;
    Spotify.savePlaylist(this.state.playlistName, trackUris).then(() => {
      this.setState({playlistName: 'New Playlist', playlistTracks: []});
    });
  }

  render(){
    return (
      <div>
        <h1><a href="/">LolaPaloza</a></h1>
        <div className="App">
          <SearchBar onSearch={this.search}/>
          <div className="App-playlist">
            <SearchResults searchResults={this.state.searchResults} onAdd={this.addTrack}/>
            <Playlist playlistTracks={this.state.playlistTracks} onNameChange={this.updatePlaylistName} onRemove={this.removeTrack} onSave={this.savePlaylist}/>
          </div>
        </div>
      </div>
    );
  }
}

export default App;